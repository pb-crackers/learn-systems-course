// @vitest-environment node
import { readFileSync } from 'node:fs'
import type { D1Database } from '@cloudflare/workers-types'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { fresh, type Study } from '../../types/study'
import { progress } from '../store'

const runtime = new Miniflare(
  convertV4MiniflareOptions({ modules: true, script: 'export default {}', d1Databases: ['DB'] }),
)
let db: D1Database

beforeAll(async () => {
  db = await runtime.getD1Database('DB')
  const migration = readFileSync(new URL('../../migrations/0001_learning.sql', import.meta.url), 'utf8')
  await db.batch(
    migration
      .split(';')
      .filter((sql) => sql.trim())
      .map((sql) => db.prepare(sql)),
  )
})

afterAll(() => runtime.dispose())

async function send(subject: string, payload?: unknown) {
  const request = new Request(
    'https://studio.example/api/progress',
    payload === undefined
      ? undefined
      : {
          method: 'PUT',
          body: JSON.stringify(payload),
          headers: { 'Content-Type': 'application/json' },
        },
  )
  const response = await progress(request, db, subject)
  return { status: response.status, body: await response.json() }
}

const initial = { study: fresh, revision: 0, generation: 0 }
const study: Study = {
  mode: 'guided',
  cursor: { lessonId: 'shell', section: 'Pipes', at: 123 },
  lessons: {
    shell: {
      completed: true,
      completedAt: '2026-09-12T12:30:00Z',
      exercisesCompleted: ['z', 'a'],
      quizPassed: false,
      quizAttempts: 0,
    },
    files: { completed: false, exercisesCompleted: [] },
  },
  attempts: {
    [crypto.randomUUID()]: {
      lessonId: 'shell',
      questionId: 'q1',
      at: 120,
      correct: true,
      choice: 0,
      kind: 'review',
    },
    [crypto.randomUUID()]: {
      lessonId: 'shell',
      questionId: 'q2',
      at: 122,
      correct: false,
      choice: -1,
      kind: 'explain',
      response: 'stdin',
      feedback: 'Try stdout',
    },
  },
  labs: { shell: { status: 'started', at: 100 } },
  checks: { 'shell:step:1': false },
  notes: { shell: 'a | b', 'shell:prediction': 'It’ll work\n第二行' },
}

it('round trips typed data and removes only omitted records for this subject', async () => {
  const first = { study, revision: 1, generation: 0 }
  for (const user of ['alice', 'bob']) {
    expect(await send(user)).toEqual({ status: 200, body: initial })
    expect(await send(user, { ...initial, study })).toEqual({ status: 200, body: first })
    expect((await send(user)).body).toEqual(first)
  }
  // Unchanged attempt history must survive a note edit without being rewritten.
  const before = await db
    .prepare('SELECT rowid, event_id FROM attempt WHERE subject = ? ORDER BY rowid')
    .bind('alice')
    .all()
  const edited = {
    ...study,
    lessons: { shell: { completed: true, exercisesCompleted: ['a'] } },
    notes: { shell: 'edited' },
    checks: {},
    labs: {},
    cursor: null,
    mode: 'recall',
  }
  expect((await send('alice', { ...first, study: { ...edited, attempts: {} } })).status).toBe(200)
  expect((await send('alice')).body).toEqual({ study: edited, revision: 2, generation: 0 })
  const after = await db
    .prepare('SELECT rowid, event_id FROM attempt WHERE subject = ? ORDER BY rowid')
    .bind('alice')
    .all()
  expect(after.results).toEqual(before.results)
  expect((await send('bob')).body).toEqual(first)
})

it('admits one concurrent writer, returns the winner on conflict, and fences stale generations', async () => {
  const other = { ...fresh, notes: { shell: 'different' }, mode: 'compose' }
  const results = await Promise.all([study, other].map((value) => send('race', { ...initial, study: value })))
  const winner = results.findIndex((result) => result.status === 200)
  expect(winner).toBeGreaterThanOrEqual(0)
  const current = { study: [study, other][winner], revision: 1, generation: 0 }
  expect(results[1 - winner]).toEqual({ status: 409, body: current })
  expect((await send('race')).body).toEqual(current)
  const kept = { ...fresh, notes: current.study.notes }
  const reset = { study: kept, revision: 2, generation: 1 }
  expect(await send('race', { ...current, study: kept, reset: true })).toEqual({ status: 200, body: reset })
  expect(await send('race', { ...current, revision: 2 })).toEqual({ status: 409, body: reset })
  expect(await send('race', { ...current, reset: true })).toEqual({ status: 409, body: reset })
  expect((await send('race')).body).toEqual(reset)
})

it('rejects invalid records and oversized text without changing the version', async () => {
  const attempt = Object.values(study.attempts)[0]
  for (const bad of [
    { ...initial, subject: 'alice' },
    { ...initial, revision: -1 },
    { ...initial, reset: 1 },
    { ...initial, study: { ...fresh, mode: 'challenge' } },
    { ...initial, study: { ...fresh, checks: { x: 1 } } },
    { ...initial, study: { ...fresh, attempts: { [crypto.randomUUID()]: { ...attempt, choice: -1 } } } },
    { ...initial, study: { ...fresh, notes: { ['__proto__']: 'bad' } } },
    { ...initial, study: { ...fresh, notes: { x: 'x'.repeat(16001) } } },
  ])
    expect((await send('invalid', bad)).status).toBe(400)
  expect((await send('invalid')).body).toEqual(initial)
})
