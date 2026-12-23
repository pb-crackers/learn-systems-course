'use client'

import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { QuizQuestion } from '@/types/quiz'
import type { Study } from '@/types/study'

type Attempt = Study['attempts'][string]

interface QuizProps {
  question: QuizQuestion
  disabled?: boolean
  attempt?: Attempt
  onAnswer: (choice: number) => void
  onNext?: () => void
}

export function Quiz({ question, attempt, onAnswer, onNext, disabled }: QuizProps) {
  const name = useId()
  const [choice, setChoice] = useState<number>()
  const [retrying, setRetrying] = useState<number>()
  const first = useRef<HTMLInputElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const result = retrying === attempt?.at ? undefined : attempt
  const selected = result?.choice ?? choice

  return (
    <form onSubmit={event => {
      event.preventDefault()
      if (choice !== undefined && !result && !disabled) {
        onAnswer(choice)
        requestAnimationFrame(() => feedback.current?.focus())
      }
    }}>
      <fieldset disabled={disabled || !!result} className="min-w-0 space-y-2">
        <legend className="mb-4 text-lg font-medium leading-snug">{question.question}</legend>
        {question.options.map((option, index) => (
          <label key={index} className={cn(
            'flex min-h-12 items-start gap-3 rounded-md border px-3 py-3 leading-snug has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
            selected === index ? 'border-primary bg-primary/5' : 'border-border',
            !result && 'cursor-pointer hover:border-primary'
          )}>
            <input type="radio" ref={index === 0 ? first : undefined} name={name}
              checked={selected === index} onChange={() => setChoice(index)}
              className="mt-1 size-4 shrink-0 accent-primary" />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      <div role="status" aria-atomic="true" ref={feedback} tabIndex={-1} className="scroll-mb-32">
        {result && (
          <div className="mt-5 space-y-2 leading-relaxed">
            <p className="font-medium">
              {result.correct ? 'Correct.' : `Not quite. The answer is: ${question.options[question.correctIndex]}`}
            </p>
            <p>{question.explanation}</p>
          </div>
        )}
      </div>
      {!result ? (
        <Button key="submit" type="submit" className="mt-5 h-11 px-5" disabled={disabled || choice === undefined}>Check answer</Button>
      ) : !result.correct ? (
        <Button key="retry" type="button" className="mt-5 h-11 px-5" onClick={() => {
          setRetrying(result.at)
          setChoice(undefined)
          requestAnimationFrame(() => first.current?.focus())
        }}>Try again</Button>
      ) : onNext && (
        <Button key="next" type="button" className="mt-5 h-11 px-5" onClick={onNext}>Next question</Button>
      )}
    </form>
  )
}
