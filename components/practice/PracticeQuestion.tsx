'use client'

import Link from 'next/link'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import type { Question, Study } from '@/types/study'
import { FollowUp, TutorNotice, useTutor } from './Tutor'

type Result = Omit<Study['attempts'][string], 'at' | 'lessonId' | 'questionId'>
interface Props {
  question: Question
  preferExplain: boolean
  last: boolean
  onAnswer: (result: Result) => void
  onNext: () => void
}

const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 py-2 font-medium text-primary-foreground enabled:hover:opacity-90 disabled:opacity-50'
const secondary = 'min-h-12 rounded-md border border-border px-4 py-2 font-medium hover:bg-muted'

function openPrompt(q: Question) {
  if (q.id === 'hw-q1') return 'A CPU is ready for its next instruction. What three steps does it take, in order?'
  if (q.id === 'hw-q2') return 'The control unit has decoded an addition instruction. Which CPU component computes the sum?'
  if (/\b(which of|following|which (statement|option|choice)|these (commands|examples)|looking at the|above|below)\b/i.test(q.question)) return null
  const reference = q.options[q.correctIndex].trim().toLowerCase()
  if (q.question.toLowerCase().includes(reference)) return null
  return q.question
}

export function PracticeQuestion({ question: q, preferExplain, last, onAnswer, onNext }: Props) {
  const prompt = openPrompt(q)
  const [explain, setExplain] = useState(preferExplain && !!prompt)
  const [choice, setChoice] = useState(-1)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<Result>()
  const [revealed, setRevealed] = useState(false)
  const { ask, error, pending } = useTutor(q)
  const feedback = useRef<HTMLDivElement>(null)
  const reference = q.options[q.correctIndex]

  useLayoutEffect(() => {
    if (result || revealed) feedback.current?.focus()
  }, [result, revealed])

  function record(attempt: Result) {
    setResult(attempt)
    onAnswer(attempt)
  }

  return (
    <article>
      <h2 id="practice-question" className="mt-5 mb-6 whitespace-pre-wrap font-[Georgia,serif] text-2xl leading-snug text-pretty sm:text-[1.75rem]">{prompt ?? q.question}</h2>
      {prompt && !result && !revealed && (
        <div role="group" aria-label="Answer format" className="mb-5 flex flex-wrap gap-x-5 border-b border-border text-base">
          {['Multiple choice', 'Explain'].map((label, i) => (
            <button key={label} type="button" disabled={pending} aria-pressed={explain === !!i} onClick={() => setExplain(!!i)}
              className="min-h-11 border-b-2 border-transparent text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:font-medium aria-pressed:text-primary">{label}</button>
          ))}
        </div>
      )}
      <form onSubmit={async event => {
        event.preventDefault()
        if (pending || result || revealed) return
        if (!explain) {
          if (choice !== -1) record({ kind: 'review', choice, correct: choice === q.correctIndex })
          return
        }
        if (!answer.trim()) return
        const grade = await ask(answer.trim())
        if (grade) record({ kind: 'explain', response: answer, choice: -1, correct: grade.correct, feedback: grade.feedback })
      }}>
        {explain ? (
          <div className="space-y-2">
            <label htmlFor="explanation" className="font-medium">{result || revealed ? 'Your answer' : 'Explain your reasoning in your own words.'}</label>
            <textarea id="explanation" aria-describedby="practice-question" readOnly={pending || !!result || revealed} rows={5} maxLength={3000}
              className="mt-2 block w-full rounded-md border border-input bg-card p-4 text-lg leading-relaxed focus-visible:outline-primary" value={answer} onChange={e => setAnswer(e.target.value)} />
            {!result && !revealed && <TutorNotice />}
          </div>
        ) : (
          <fieldset aria-labelledby="practice-question" className="min-w-0 space-y-3" disabled={!!result}>
            {q.options.map((option, i) => {
              const selected = i === choice
              const correct = result && i === q.correctIndex
              return (
                <label key={i} className={`flex min-h-14 items-start gap-3 rounded-md border p-3 text-lg leading-snug has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:p-4 ${correct || (!result && selected) ? 'border-primary bg-primary/5' : 'border-border'} ${!result ? 'cursor-pointer hover:bg-muted' : ''}`}>
                  <input className="sr-only" type="radio" name="answer" checked={selected} onChange={() => setChoice(i)} />
                  <span className={`inline-grid size-7 shrink-0 place-items-center rounded-full border font-mono text-sm ${selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>
                    {correct ? <Check aria-label="Correct" className="size-4" /> : selected && result ? <X aria-label="Incorrect" className="size-4" /> : String.fromCharCode(65 + i)}
                  </span>
                  <span className="whitespace-pre-wrap">{option}{selected && <span className="mt-1 block text-sm font-medium text-primary">{result ? 'Your answer' : 'Selected'}</span>}</span>
                </label>
              )
            })}
          </fieldset>
        )}
        {!result && !revealed && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button className={primary} disabled={pending || (explain ? !answer.trim() : choice === -1)}>
              {pending ? 'Checking…' : explain && error ? 'Retry grading' : 'Check answer'}
            </button>
            {explain && error && !pending && <button className={secondary} type="button" disabled={!answer.trim()} onClick={() => setRevealed(true)}>Review it myself</button>}
          </div>
        )}
        {pending && <span className="sr-only" role="status">The tutor is checking your answer.</span>}
        {explain && error && !revealed && !result && <p role="alert" className="mt-4">{error} Your answer is still here.</p>}
      </form>
      {(result || revealed) && (
        <div ref={feedback} tabIndex={-1} className="mt-7 scroll-mt-24 outline-none">
          <h3 role="status" className="font-[Georgia,serif] text-2xl">
            {!result ? 'Compare your answer' : result.correct ? 'Correct' : 'Not quite'}
            {revealed && result && <span className="ml-2 text-base text-muted-foreground">Self-reviewed</span>}
          </h3>
          {result?.feedback && <p className="mt-3 whitespace-pre-wrap text-lg leading-relaxed">{result.feedback}</p>}
          <div className="mt-5 border-y border-border py-5 text-lg leading-relaxed">
            <p className="text-sm font-semibold text-primary">Reference answer</p>
            <p className="mt-1 whitespace-pre-wrap font-medium">{reference}</p>
            <p className="mt-2 whitespace-pre-wrap">{q.explanation}</p>
            <Link href={`/modules/${q.lessonId}`} className="mt-3 inline-block text-base text-primary underline underline-offset-4">Read the lesson: {q.title}</Link>
          </div>
          {!result ? (
            <>
              <p className="mt-4 text-muted-foreground">How did your answer compare? Self-review won’t extend your review interval.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {[false, true].map(correct => <button key={String(correct)} className={secondary} type="button" onClick={() => record({ kind: 'explain', choice: -1, response: answer, correct })}>{correct ? 'I got it right' : 'I missed it'}</button>)}
              </div>
            </>
          ) : (
            <>
              <button type="button" className={`${primary} mt-5`} onClick={onNext}>{last ? 'Finish practice' : 'Next question'} <ArrowRight aria-hidden className="size-4" /></button>
              <FollowUp question={q} answer={result.response ?? q.options[result.choice]} feedback={result.feedback ?? q.explanation} />
            </>
          )}
        </div>
      )}
    </article>
  )
}
