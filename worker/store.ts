import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types'
import { fresh, type Study } from '../types/study'

type Snapshot = { study: Study; revision: number; generation: number }
type Write = Snapshot & { reset?: boolean }
const maxBytes = 8 * 1024 * 1024

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function fields(value: unknown, names: string[]): value is Record<string, unknown> {
  return record(value) && Object.keys(value).every((key) => names.includes(key))
}

function text(value: unknown, limit = 16000): value is string {
  return typeof value === 'string' && value.length <= limit && !value.includes('\0')
}

function id(value: unknown) {
  return text(value, 512) && value.trim() !== '' && !(value in Object.prototype)
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function timestamp(value: unknown) {
  return count(value) && value <= 8640000000000000
}

function date(value: unknown) {
  return value === undefined || (text(value, 40) && Number.isFinite(Date.parse(value)))
}

function entries(value: unknown, limit: number, valid: (item: unknown, key: string) => boolean) {
  if (!record(value)) return false
  const keys = Object.keys(value)
  return keys.length <= limit && keys.every((key) => id(key) && valid(value[key], key))
}

function validWrite(value: unknown): value is Write {
  if (
    !fields(value, ['study', 'revision', 'generation', 'reset']) ||
    !count(value.revision) ||
    !count(value.generation) ||
    (value.reset !== undefined && typeof value.reset !== 'boolean')
  )
    return false
  const s = value.study
  if (!fields(s, ['cursor', 'lessons', 'attempts', 'labs', 'checks', 'notes', 'mode'])) return false
  const c = s.cursor
  let exerciseCount = 0
  return (
    (s.mode === null || s.mode === 'guided' || s.mode === 'recall' || s.mode === 'compose') &&
    (c === null ||
      (fields(c, ['lessonId', 'section', 'at']) &&
        id(c.lessonId) &&
        text(c.section, 512) &&
        timestamp(c.at))) &&
    entries(
      s.lessons,
      1024,
      (l) =>
        fields(l, [
          'completed',
          'completedAt',
          'exercisesCompleted',
          'quizPassed',
          'quizPassedAt',
          'quizAttempts',
        ]) &&
        typeof l.completed === 'boolean' &&
        date(l.completedAt) &&
        date(l.quizPassedAt) &&
        (l.quizPassed === undefined || typeof l.quizPassed === 'boolean') &&
        (l.quizAttempts === undefined || count(l.quizAttempts)) &&
        Array.isArray(l.exercisesCompleted) &&
        l.exercisesCompleted.length <= 512 &&
        (exerciseCount += l.exercisesCompleted.length) <= 10000 &&
        l.exercisesCompleted.every(id),
    ) &&
    entries(
      s.attempts,
      25000,
      (a, key) =>
        /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key) &&
        fields(a, ['lessonId', 'questionId', 'at', 'correct', 'choice', 'kind', 'response', 'feedback']) &&
        id(a.lessonId) &&
        id(a.questionId) &&
        timestamp(a.at) &&
        typeof a.correct === 'boolean' &&
        (a.kind === 'explain'
          ? a.choice === -1
          : (a.kind === 'inline' || a.kind === 'exit' || a.kind === 'review') &&
            count(a.choice) &&
            a.choice < 32) &&
        (a.response === undefined || text(a.response)) &&
        (a.feedback === undefined || text(a.feedback)),
    ) &&
    entries(
      s.labs,
      1024,
      (l) =>
        fields(l, ['status', 'at']) &&
        timestamp(l.at) &&
        (l.status === 'queued' || l.status === 'started' || l.status === 'complete'),
    ) &&
    entries(s.checks, 10000, (checked) => typeof checked === 'boolean') &&
    entries(s.notes, 4096, (body) => text(body))
  )
}

async function parse(request: Request): Promise<Write | Response> {
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let json = ''
  while (reader) {
    const { value, done } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > maxBytes) {
      await reader.cancel()
      return reply({ error: 'Progress payload too large' }, 413)
    }
    json += decoder.decode(value, { stream: true })
  }
  let body: unknown
  try {
    body = JSON.parse(json + decoder.decode())
  } catch {
    return reply({ error: 'Invalid JSON' }, 400)
  }
  return validWrite(body) ? body : reply({ error: 'Invalid progress' }, 400)
}

// One batch gives the client a consistent snapshot, including during a reset.
async function load(db: D1Database, subject: string): Promise<Snapshot> {
  const select = (columns: string, table: string, order = '') =>
    db.prepare(`SELECT ${columns} FROM ${table} WHERE subject = ? ${order}`).bind(subject)
  const [owner, lessons, exercises, attempts, labs, checks, notes] = await db.batch<Record<string, unknown>>([
    select('revision, generation, mode, cursor_lesson, cursor_section, cursor_at', 'learner'),
    select('lesson_id, completed, completed_at, quiz_passed, quiz_passed_at, quiz_attempts', 'lesson'),
    select('lesson_id, exercise_id', 'exercise', 'ORDER BY generation, lesson_id, position'),
    select(
      'event_id, lesson_id, question_id, answered_at, correct, choice, kind, response, feedback',
      'attempt',
    ),
    select('lab_id, status, updated_at', 'lab'),
    select('item_id, checked', 'check_item'),
    select('note_id, body', 'note'),
  ])
  const row = owner.results[0]
  if (!row) return { study: fresh, revision: 0, generation: 0 }
  const study: Study = {
    mode: row.mode as Study['mode'],
    cursor:
      row.cursor_lesson === null
        ? null
        : {
            lessonId: row.cursor_lesson as string,
            section: row.cursor_section as string,
            at: row.cursor_at as number,
          },
    lessons: {},
    attempts: {},
    labs: {},
    checks: {},
    notes: {},
  }
  for (const l of lessons.results) {
    study.lessons[l.lesson_id as string] = {
      completed: Boolean(l.completed),
      completedAt: (l.completed_at as string) ?? undefined,
      exercisesCompleted: [],
      quizPassed: l.quiz_passed === null ? undefined : Boolean(l.quiz_passed),
      quizPassedAt: (l.quiz_passed_at as string) ?? undefined,
      quizAttempts: (l.quiz_attempts as number) ?? undefined,
    }
  }
  for (const e of exercises.results)
    study.lessons[e.lesson_id as string].exercisesCompleted.push(e.exercise_id as string)
  for (const a of attempts.results) {
    study.attempts[a.event_id as string] = {
      lessonId: a.lesson_id as string,
      questionId: a.question_id as string,
      at: a.answered_at as number,
      correct: Boolean(a.correct),
      choice: a.choice as number,
      kind: a.kind as Study['attempts'][string]['kind'],
      response: (a.response as string) ?? undefined,
      feedback: (a.feedback as string) ?? undefined,
    }
  }
  for (const l of labs.results) {
    study.labs[l.lab_id as string] = {
      status: l.status as Study['labs'][string]['status'],
      at: l.updated_at as number,
    }
  }
  for (const c of checks.results) study.checks[c.item_id as string] = Boolean(c.checked)
  for (const n of notes.results) study.notes[n.note_id as string] = n.body as string
  return { study, revision: row.revision as number, generation: row.generation as number }
}

type Row = (string | number | boolean | undefined)[]

// JSON is only a transport for bound rows, never stored. Keep each parameter below
// D1's 2 MB string limit, even with non-ASCII text (up to 3 bytes per UTF-16 unit).
function* chunks(rows: Row[]) {
  let chunk = '['
  for (const row of rows) {
    const item = JSON.stringify(row)
    if (chunk.length + item.length > 600000) {
      yield chunk + ']'
      chunk = '['
    }
    chunk += (chunk.length === 1 ? '' : ',') + item
  }
  if (chunk.length > 1) yield chunk + ']'
}

async function save(db: D1Database, subject: string, write: Write) {
  const { study, revision, generation, reset } = write
  const statements: D1PreparedStatement[] = []
  if (revision === 0 && generation === 0) {
    statements.push(
      db.prepare('INSERT INTO learner(subject) VALUES (?) ON CONFLICT DO NOTHING').bind(subject),
    )
  }
  // D1 runs a batch transactionally. All mutations test the same owner version;
  // only the last statement advances it, so a competing batch cannot leak writes.
  const guard = 'subject = ? AND generation = ? AND revision = ?'
  const owner = [subject, generation, revision]
  function sync(table: string, keys: string[], columns: string[], rows: Row[]) {
    const key = keys.join(', ')
    const all = [...keys, ...columns]
    const extract = (_: string, i: number) => `json_extract(value, '$[${i}]')`
    // Attempts are an append-only stream of UUIDs; ordinary writes send only new answers.
    if (table !== 'attempt' || reset) {
      const ids = [...chunks(rows.map((row) => row.slice(0, keys.length)))]
      const keep = ids.map(() => `(${key}) NOT IN (SELECT ${keys.map(extract)} FROM json_each(?))`)
      statements.push(
        db
          .prepare(
            `DELETE FROM ${table} WHERE subject = ? AND generation = ?
        AND EXISTS (SELECT 1 FROM learner WHERE ${guard}) ${keep.map((test) => `AND ${test}`).join(' ')}`,
          )
          .bind(subject, generation, ...owner, ...ids),
      )
    }
    if (!rows.length) return
    const update = columns.map((c) => `${c} = excluded.${c}`).join(', ')
    const changed = columns.map((c) => `${c} IS NOT excluded.${c}`).join(' OR ')
    const upsert = db.prepare(`INSERT INTO ${table} (subject, generation, ${all})
      SELECT subject, generation, ${all.map(extract)} FROM learner, json_each(?) WHERE ${guard}
      ON CONFLICT (subject, generation, ${key}) DO UPDATE SET ${update} WHERE ${changed}`)
    for (const chunk of chunks(rows)) statements.push(upsert.bind(chunk, ...owner))
  }
  const lessons = Object.entries(study.lessons)
  sync(
    'lesson',
    ['lesson_id'],
    ['completed', 'completed_at', 'quiz_passed', 'quiz_passed_at', 'quiz_attempts'],
    lessons.map(([id, l]) => [id, l.completed, l.completedAt, l.quizPassed, l.quizPassedAt, l.quizAttempts]),
  )
  sync(
    'exercise',
    ['lesson_id', 'position'],
    ['exercise_id'],
    lessons.flatMap(([id, l]) => l.exercisesCompleted.map((exercise, i) => [id, i, exercise])),
  )
  sync(
    'attempt',
    ['event_id'],
    ['lesson_id', 'question_id', 'answered_at', 'correct', 'choice', 'kind', 'response', 'feedback'],
    Object.entries(study.attempts).map(([id, a]) => [
      id,
      a.lessonId,
      a.questionId,
      a.at,
      a.correct,
      a.choice,
      a.kind,
      a.response,
      a.feedback,
    ]),
  )
  sync(
    'lab',
    ['lab_id'],
    ['status', 'updated_at'],
    Object.entries(study.labs).map(([id, l]) => [id, l.status, l.at]),
  )
  sync('check_item', ['item_id'], ['checked'], Object.entries(study.checks))
  sync('note', ['note_id'], ['body'], Object.entries(study.notes))
  const cursor = study.cursor
  statements.push(
    db
      .prepare(
        `UPDATE learner SET revision = revision + 1, generation = generation + ?,
    mode = ?, cursor_lesson = ?, cursor_section = ?, cursor_at = ? WHERE ${guard} RETURNING revision, generation`,
      )
      .bind(
        reset ? 1 : 0,
        study.mode,
        cursor?.lessonId ?? null,
        cursor?.section ?? null,
        cursor?.at ?? null,
        ...owner,
      ),
  )
  const results = await db.batch<{ revision: number; generation: number }>(statements)
  return results[results.length - 1].results[0]
}

export async function progress(request: Request, db: D1Database, subject: string): Promise<Response> {
  if (request.method === 'GET') return reply(await load(db, subject))
  if (request.method !== 'PUT') return reply({ error: 'Method not allowed' }, 405)
  const write = await parse(request)
  if (write instanceof Response) return write
  const version = await save(db, subject, write)
  return version ? reply({ study: write.study, ...version }) : reply(await load(db, subject), 409)
}
