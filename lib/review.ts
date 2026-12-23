import type { Question, Study } from '@/types/study'

const intervals = [1, 3, 7, 14, 30]
const day = 86_400_000

interface Review {
  stage: number
  due: number
}

function key(lessonId: string, questionId: string) {
  return `${lessonId}\0${questionId.endsWith('-delayed') ? 'transfer' : questionId}`
}

function schedule(study: Study) {
  const reviews = new Map<string, Review>()
  // Each Origins exit unlocks a new transfer problem, held back until the next day.
  for (const [lessonId, lesson] of Object.entries(study.lessons)) {
    if (lessonId.startsWith('00-origins/') && lesson.quizPassedAt) {
      reviews.set(key(lessonId, 'transfer'), { stage: 0, due: Date.parse(lesson.quizPassedAt) + day })
    }
  }
  // Cloud merges need not arrive in answer order. At an exact tie, a miss wins.
  const attempts = Object.values(study.attempts).sort(
    (a, b) => a.at - b.at || Number(a.correct) - Number(b.correct),
  )
  for (const attempt of attempts) {
    const id = key(attempt.lessonId, attempt.questionId)
    const previous = reviews.get(id)
    if (previous && attempt.correct && attempt.at < previous.due) continue
    // Self-assessment follows a reveal; only independent recall earns a longer gap.
    const independent = attempt.kind !== 'explain' || !!attempt.feedback
    const stage =
      previous && attempt.correct && independent ? Math.min(previous.stage + 1, intervals.length - 1) : 0
    reviews.set(id, { stage, due: attempt.at + intervals[stage] * day })
  }
  return reviews
}

export function dueCount(study: Study, now = Date.now()) {
  let count = 0
  for (const review of schedule(study).values()) {
    if (review.due <= now) count++
  }
  return count
}

export function practiceQueue(study: Study, bank: Question[], now = Date.now()) {
  const reviews = schedule(study)
  const dueAt = (q: Question) => reviews.get(key(q.lessonId, q.id))?.due
  const scheduled = bank.filter((q) => dueAt(q) !== undefined)
  scheduled.sort((a, b) => dueAt(a)! - dueAt(b)!)
  const due = scheduled.filter((q) => dueAt(q)! <= now)
  if (due.length) return { questions: due, scheduled: true }

  // Sample across studied lessons before moving on to new material.
  const seen = new Set(Object.keys(study.lessons))
  if (study.cursor) seen.add(study.cursor.lessonId)
  for (const attempt of Object.values(study.attempts)) seen.add(attempt.lessonId)
  const unseen = bank.filter((q) => dueAt(q) === undefined && !q.id.endsWith('-delayed'))
  const questions: Question[] = []
  const sampled = new Set<string>()
  for (const q of unseen) {
    if (!seen.has(q.lessonId) || sampled.has(q.lessonId)) continue
    questions.push(q)
    sampled.add(q.lessonId)
    if (questions.length === 5) break
  }
  for (const q of unseen.length
    ? unseen
    : scheduled.filter((q) => !q.id.endsWith('-delayed') || reviews.get(key(q.lessonId, q.id))!.stage > 0)) {
    if (questions.length === 5) break
    if (!questions.includes(q)) questions.push(q)
  }
  return { questions, scheduled: false, nextDue: scheduled[0] && dueAt(scheduled[0]) }
}
