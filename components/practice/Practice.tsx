'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import { practiceQueue } from '@/lib/review'
import type { Question } from '@/types/study'
import { PracticeQuestion } from './PracticeQuestion'
import { Drawing } from '@/components/layout/Drawing'

type Props = { bank: Question[] }

export function Practice({ bank }: Props) {
  const { isHydrated } = useProgress()
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-28 text-foreground [overflow-wrap:anywhere] sm:px-8 sm:pt-14">
      <header className="draft-title">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Daily practice</h1>
        <Drawing subject="review" />
      </header>
      {isHydrated ? <Session bank={bank} /> : <p role="status" className="mt-4 text-muted-foreground">Loading your review…</p>}
    </div>
  )
}

function Session({ bank }: Props) {
  const { study, updateStudy } = useProgress()
  // Freeze the order while each saved answer changes the live schedule.
  const [queue, setQueue] = useState(() => practiceQueue(study, bank))
  const [retries, setRetries] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [misses, setMisses] = useState<Question[]>([])
  const start = useRef<HTMLDivElement>(null)
  const { scheduled } = queue
  const questions = queue.questions.slice(0, 5)
  const original = questions.length
  const retry = index >= original
  const total = original + retries.length
  const question = retry ? retries[index - original] : questions[index]

  function focusStart() {
    requestAnimationFrame(() => {
      start.current?.focus({ preventScroll: true })
      start.current?.scrollIntoView({ block: 'start' })
    })
  }

  if (!question) {
    const next = practiceQueue(study, bank)
    return (
      <div ref={start} tabIndex={-1} className="mt-8 scroll-mt-24 border-t border-border py-7 outline-none">
        <h2 className="font-[Georgia,serif] text-3xl">{total ? 'Session complete' : 'No questions available'}</h2>
        {total > 0 && <p className="mt-3 text-lg">{original} {scheduled ? 'scheduled' : 'extra'} {original === 1 ? 'question' : 'questions'} answered. {misses.length ? 'Revisit these explanations before your next review.' : 'No misses this round.'}</p>}
        {misses.map(q => (
          <Link key={`${q.lessonId}/${q.id}`} href={`/modules/${q.lessonId}`} className="mt-4 flex items-start gap-3 border-t border-border pt-4 text-primary hover:underline">
            <BookOpen className="mt-1 size-5 shrink-0" aria-hidden />{q.question}
          </Link>
        ))}
        <div className="mt-8 flex flex-wrap items-center gap-5">
          {!!next.questions.length && (
            <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-5 font-medium text-primary-foreground hover:opacity-90" onClick={() => {
              setQueue(next)
              setRetries([])
              setIndex(0)
              setMisses([])
              focusStart()
            }}>
              {next.scheduled ? 'Review due questions' : 'More practice'} <ArrowRight className="size-4" aria-hidden />
            </button>
          )}
          <Link className="py-3 text-primary underline underline-offset-4" href="/">Back to today</Link>
        </div>
      </div>
    )
  }

  return (
    <div ref={start} tabIndex={-1} className="scroll-mt-20 outline-none">
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        {scheduled ? `${queue.questions.length} ${queue.questions.length === 1 ? 'question is' : 'questions are'} due. ${queue.questions.length > original ? 'Start with five. ' : ''}Missed questions return tomorrow.` : queue.nextDue ? (
          <>Nothing due yet. Next review: {new Date(queue.nextDue).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}. Try extra practice below.</>
        ) : 'Start with a few questions. Your first review will be due in one day.'}
      </p>
      <div className="mt-7 h-1 bg-muted" aria-hidden>
        <div className="h-full bg-primary" style={{ width: `${100 * index / total}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-sm text-muted-foreground" aria-live="polite">
        <span>{question.title}</span>
        <span className="text-primary">{retry ? 'Try again' : scheduled ? 'Review' : 'Practice'} · {index + 1} / {total}</span>
      </div>
      <PracticeQuestion key={index} question={question} preferExplain={study.mode === 'compose' || (scheduled && study.mode !== 'guided')} last={index === total - 1}
        onAnswer={result => {
          const id = crypto.randomUUID()
          const attempt = { ...result, lessonId: question.lessonId, questionId: question.id, at: Date.now() }
          updateStudy(prev => ({ ...prev, attempts: { ...prev.attempts, [id]: attempt } }))
          if (!retry && !result.correct) {
            setMisses(prev => [...prev, question])
            // One correction per miss. Same-session retries never earn a longer interval.
            setRetries(prev => [...prev, question])
          }
        }}
        onNext={() => {
          setIndex(index + 1)
          focusStart()
        }} />
    </div>
  )
}
