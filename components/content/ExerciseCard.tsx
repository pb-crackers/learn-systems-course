'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, ChevronDown } from 'lucide-react'
import type { ExerciseCardProps, ExerciseMode } from '@/types/exercises'
import { DIFFICULTY_MODE_DEFAULT } from '@/types/exercises'
import { useProgress } from '@/hooks/useProgress'
import { AnnotatedCommand } from './AnnotatedCommand'
import { NoteField } from './LessonNote'
import { useLab } from './useLab'

function resolveMode({ difficulty, mode }: ExerciseCardProps, preference: ExerciseMode | null): ExerciseMode {
  if (difficulty === 'Foundation') return 'guided'
  if (mode) return mode
  if (difficulty === 'Intermediate' && preference === 'compose') return 'recall'
  return preference ?? DIFFICULTY_MODE_DEFAULT[difficulty]
}

export function ExerciseCard(props: ExerciseCardProps) {
  const { title, scenario, difficulty, objective, steps = [], children, annotated, challengePrompt } = props
  const { preferredMode } = useProgress()
  const { lessonId, status, isHydrated, setStatus, isChecked, setChecked } = useLab()
  const [expanded, setExpanded] = useState<boolean | null>(null)
  const open = expanded ?? (status === 'started' || status === 'complete')
  const mode = resolveMode(props, preferredMode)
  const composing = mode === 'compose' && challengePrompt
  const next = !composing && steps.find(step => !isChecked(`step:${step.step}`))

  useEffect(() => {
    function revealLab() {
      if (window.location.hash === '#lab') setExpanded(true)
    }
    revealLab()
    window.addEventListener('hashchange', revealLab)
    return () => window.removeEventListener('hashchange', revealLab)
  }, [])

  return (
    <section id="lab" aria-labelledby="lab-title" className="not-prose my-9 min-w-0 scroll-mt-24 border-y border-border py-6 text-[1.0625rem] leading-relaxed [overflow-wrap:anywhere]">
      <h3 id="lab-title" className="font-[family-name:Georgia,serif] text-2xl leading-tight sm:text-3xl">{title}</h3>
      <div className="my-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-sm text-muted-foreground">
        <span>Computer lab · {difficulty}</span>
        {isHydrated && status && (
          <span role="status" className="text-amber-800 dark:text-amber-400">
            {status === 'complete' ? 'Built' : status === 'queued' ? 'Queued' : 'In progress'}
          </span>
        )}
      </div>
      <p>{objective || scenario}</p>
      <div className="mt-5">
        <NoteField noteId={`${lessonId}:prediction`} label="Prediction · What do you expect to happen?" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {!isHydrated ? <span role="status">Loading lab…</span> : !status ? (
          <button type="button" onClick={() => setStatus('queued')} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 py-2 text-base font-medium text-primary-foreground hover:opacity-90">
            <Bookmark className="size-4" aria-hidden="true" /> Save for computer
          </button>
        ) : (
          <Link href="/labs" className="inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:underline">
            <Bookmark className="size-4" aria-hidden="true" /> Open workbench
          </Link>
        )}
        <button
          type="button"
          aria-expanded={open}
          disabled={!isHydrated}
          onClick={() => setExpanded(!open)}
          className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary hover:underline"
        >
          {open ? 'Hide instructions' : 'View instructions'}
          <ChevronDown aria-hidden="true" className={open ? 'size-4 rotate-180' : 'size-4'} />
        </button>
      </div>
      {open && isHydrated && (
        <div className="mt-5 space-y-5 border-t border-border pt-5">
          {scenario && objective && <p>{scenario}</p>}
          {status === 'started' || status === 'complete' ? (
            <a href={next && status !== 'complete' ? `#lab-step-${next.step}` : '#lab-results'} className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">
              {next && status !== 'complete' ? `Resume at step ${next.step}` : 'Go to verification'}
            </a>
          ) : (
            <button type="button" className="min-h-11 rounded-md border border-primary px-4 text-base font-medium text-primary hover:bg-muted" onClick={() => setStatus('started')}>
              Start lab
            </button>
          )}
          {composing ? <p>{challengePrompt}</p> : (
            <ol className="space-y-6">
              {steps.map(({ step, description, command, annotations }) => (
                <li key={step} id={`lab-step-${step}`} className="scroll-mt-24">
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                    <input
                      type="checkbox"
                      className="mt-1 size-5 shrink-0 accent-primary"
                      checked={isChecked(`step:${step}`)}
                      onChange={event => setChecked(`step:${step}`, event.target.checked)}
                    />
                    <span><span className="mr-2 font-mono text-sm text-muted-foreground">{step}.</span>{description}</span>
                  </label>
                  {command && (
                    <details open={mode !== 'recall'} className="[&_td]:whitespace-normal [&_code]:whitespace-pre-wrap">
                      <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-primary">
                        Command for step {step}
                      </summary>
                      {annotated && annotations?.length ? (
                        <AnnotatedCommand command={command} annotations={annotations} />
                      ) : (
                        <code className="block rounded-md bg-muted p-3 font-mono text-sm">{command}</code>
                      )}
                    </details>
                  )}
                </li>
              ))}
            </ol>
          )}
          {children}
        </div>
      )}
    </section>
  )
}
