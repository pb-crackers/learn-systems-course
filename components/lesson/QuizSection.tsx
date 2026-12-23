'use client'

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useProgress } from '@/hooks/useProgress'
import type { QuizQuestion } from '@/types/quiz'
import type { Study } from '@/types/study'
import { Quiz } from './Quiz'

type Attempt = Study['attempts'][string]
type Kind = 'inline' | 'exit'

interface Checks {
  questions: QuizQuestion[]
  answers: Map<string, Attempt>
  submit: (question: QuizQuestion, kind: Kind, choice: number, last?: boolean) => void
  ready: boolean
  passed: boolean
}

const LessonChecks = createContext<Checks | null>(null)

function useChecks() {
  const checks = useContext(LessonChecks)
  if (!checks) throw new Error('Lesson checks require QuizSection')
  return checks
}

export function QuizSection({ lessonId, questions, children }: {
  lessonId: string
  questions: QuizQuestion[]
  children: ReactNode
}) {
  const { study, updateStudy, markQuizPassed, isHydrated } = useProgress()
  const answers = useMemo(() => {
    const byQuestion = new Map<string, Attempt>()
    for (const attempt of Object.values(study.attempts)) {
      if (attempt.lessonId !== lessonId || (attempt.kind !== 'exit' && attempt.kind !== 'inline')) continue
      const prev = byQuestion.get(attempt.questionId)
      // A late, stale miss from another device must not undo a correction.
      if (!prev || (!prev.correct && (attempt.correct || attempt.at >= prev.at))) {
        byQuestion.set(attempt.questionId, attempt)
      }
    }
    return byQuestion
  }, [lessonId, study.attempts])

  function submit(question: QuizQuestion, kind: Kind, choice: number, last = false) {
    const id = crypto.randomUUID()
    const at = Date.now()
    const correct = question.correctIndex === choice
    const attempt = { lessonId, questionId: question.id, kind, choice, correct, at }
    const section = kind === 'exit' ? 'exit-check' : `check-${question.id}`
    updateStudy(prev => ({
      ...prev,
      cursor: { lessonId, section, at },
      attempts: { ...prev.attempts, [id]: attempt },
    }))
    if (last && correct) markQuizPassed(lessonId)
  }

  return (
    <LessonChecks.Provider value={{ questions, answers, submit, ready: isHydrated, passed: !!study.lessons[lessonId]?.quizPassed }}>
      {children}
    </LessonChecks.Provider>
  )
}

export function InlineCheck({ id }: { id: string }) {
  const { questions, answers, submit, ready } = useChecks()
  const question = questions.find(q => q.id === id)
  if (!question) throw new Error(`Unknown inline question: ${id}`)
  return (
    <section id={`check-${id}`} data-inline-check={id} aria-label="Quick check"
      className="not-prose my-10 scroll-mt-24 border-y border-border py-6 text-base">
      <p className="mb-3 font-mono text-sm text-primary">Quick check</p>
      <Quiz disabled={!ready} question={question} attempt={answers.get(id)} onAnswer={choice => submit(question, 'inline', choice)} />
    </section>
  )
}

export function ExitCheck() {
  const { questions, answers, submit, ready, passed } = useChecks()
  const section = useRef<HTMLElement>(null)
  const [items, setItems] = useState<QuizQuestion[]>([])
  const [feedback, setFeedback] = useState<QuizQuestion>()

  useEffect(() => {
    // The MDX is server-rendered. Read its authored markers once, including skipped checks.
    const markers = section.current!.closest('article')!.querySelectorAll<HTMLElement>('[data-inline-check]')
    const inline = new Set(Array.from(markers, el => el.dataset.inlineCheck))
    setItems(questions.filter(question => !inline.has(question.id) && !question.id.endsWith('-delayed')))
  }, [questions])

  const pending = items.filter(q => !answers.get(q.id)?.correct)
  const current = feedback && answers.get(feedback.id)?.correct ? feedback : pending[0]
  return (
    <section id="exit-check" tabIndex={-1} ref={section} aria-label="Exit check"
      className="mt-10 scroll-mt-24 border-t border-border pt-7 text-base">
      <h2 className="mb-4 font-[Georgia,serif] text-3xl">Exit check</h2>
      {ready && items.length > 0 && (
        <>
          {current && (!passed || feedback) && (
            <>
              <p className="mb-3 font-mono text-sm text-muted-foreground">Question {items.indexOf(current) + 1} of {items.length}</p>
              <Quiz key={current.id} question={current} attempt={answers.get(current.id)}
                onAnswer={choice => {
                  if (choice === current.correctIndex) setFeedback(current)
                  submit(current, 'exit', choice, pending.length === 1)
                }}
                onNext={pending.length ? () => {
                  setFeedback(undefined)
                  section.current?.focus()
                  section.current?.scrollIntoView({ block: 'start' })
                } : undefined}
              />
            </>
          )}
          {passed && <p role="status" className="mt-5 font-medium text-primary">Checked · All {items.length} answers correct.</p>}
        </>
      )}
    </section>
  )
}
