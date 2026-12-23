import { describe, it, expect } from 'vitest'
import { merge, reconcile } from '../sync'
import { fresh, type Study } from '../../types/study'

describe('two-device progress', () => {
  it('retains independent answers and the later reading position after a revision collision', () => {
    const a = {
      lessonId: 'one',
      questionId: 'q1',
      at: 123,
      choice: 0,
      kind: 'inline' as const,
      correct: false,
    }
    const phone: Study = {
      ...fresh,
      attempts: { phone: a },
      cursor: { lessonId: 'one', section: 'earlier', at: 123 },
    }
    const laptop: Study = {
      ...fresh,
      attempts: { laptop: { ...a, at: 234 } },
      cursor: { lessonId: 'two', section: 'later', at: 234 },
    }
    const next = merge(fresh, phone, laptop)
    expect(next.cursor).toEqual(laptop.cursor)
    expect(next.attempts).toEqual({ ...phone.attempts, ...laptop.attempts })
  })
  it('preserves both edits made offline and does not duplicate one on replay', () => {
    const base = { ...fresh, notes: { one: 'start' } }
    const a = { ...fresh, notes: { one: 'first' } }
    const b = { ...fresh, notes: { one: 'second' } }
    const next = merge(base, a, b)
    expect(Object.values(next.notes)).toEqual(['second', 'first'])
    expect(merge(base, a, next)).toEqual(next)
  })
  it('keeps full offline notes through another device’s reset without restoring checks', () => {
    const a = 'a'.repeat(16000),
      b = 'b'.repeat(16000)
    const current = { ...fresh, notes: { one: a }, checks: { step: true } }
    const next = reconcile(
      { base: { study: fresh, generation: 0, revision: 1 }, current },
      { study: { ...fresh, notes: { one: b } }, generation: 1, revision: 2 },
    )
    expect(next.checks).toEqual({})
    expect(Object.values(next.notes)).toEqual([b, a])
  })
})
