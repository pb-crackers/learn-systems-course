import { describe, expect, it } from 'vitest'
import { dueCount, practiceQueue } from '@/lib/review'
import { fresh, type Question, type Study } from '@/types/study'

const day = 86_400_000
const question: Question = {
  lessonId: 'memory', title: 'Memory', id: 'q1', question: 'Which storage is volatile?',
  options: ['RAM', 'SSD', 'HDD', 'DVD'], correctIndex: 0, explanation: 'RAM needs power.',
}
const first = { lessonId: question.lessonId, questionId: question.id, kind: 'inline' as const, at: 0, correct: true, choice: 0 }

describe('daily reviews', () => {
  it('holds back a new transfer question until a day after the lesson check', () => {
    const lessonId = '00-origins/first'
    const transfer = { ...question, lessonId, id: 'first-delayed' }
    const study = { ...fresh, lessons: { [lessonId]: { completed: false, exercisesCompleted: [], quizPassedAt: new Date(0).toISOString() } } }
    expect(practiceQueue(study, [question, transfer], day - 1).questions).toEqual([question])
    expect(practiceQueue(study, [question, transfer], day).questions).toEqual([transfer])
  })
  it('advances once per delayed answer, never for early repeats, then stays at 30 days', () => {
    const study: Study = { ...fresh, attempts: { first } }
    for (const due of [1, 4, 11, 25, 55, 85]) {
      const at = day * due
      study.attempts[`early-${due}`] = { ...first, at: at - 1 }
      expect(dueCount(study, at - 1)).toBe(0)
      expect(dueCount(study, at)).toBe(1)
      study.attempts[`review-${due}`] = { ...first, at, kind: 'review' }
    }
  })

  it('replays out-of-order device history without promoting a corrected miss or a revealed answer', () => {
    const study: Study = { ...fresh, attempts: {
      corrected: { ...first, at: day * 12 + 1 },
      missed: { ...first, at: day * 12, correct: false, choice: 2 },
      second: { ...first, at: day }, first,
    } }
    expect(dueCount(study, day * 13)).toBe(1)
    study.attempts.self = { ...first, at: day * 13, kind: 'explain', choice: -1, response: 'RAM' }
    expect(dueCount(study, day * 14)).toBe(1)
    study.attempts.graded = { ...study.attempts.self, at: day * 14, feedback: 'Correct.' }
    expect(dueCount(study, day * 15)).toBe(0)
    expect(dueCount(study, day * 17)).toBe(1)
  })

  it('includes all due lessons oldest first even when question IDs overlap', () => {
    const bank = Array.from({ length: 8 }, (_, i) => ({ ...question, lessonId: `lesson-${i}` }))
    const attempts = Object.fromEntries(bank.map(({ lessonId }, i) => [lessonId, { ...first, lessonId, at: i }]))
    const study = { ...fresh, attempts }
    expect(dueCount(study, day + 6)).toBe(7)
    expect(practiceQueue(study, [...bank].reverse(), day + 6)).toEqual({ scheduled: true, questions: bank.slice(0, 7) })
    const extra = practiceQueue(study, [...bank, question], day - 1)
    expect(extra.scheduled).toBe(false)
    expect(extra.questions).toEqual([question])
  })
})
