'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Step = { label: string; detail: string; value?: string }

function Explanation({ step }: { step: Step }) {
  return <>
    {step.value && <code className="block whitespace-pre-wrap rounded-md bg-accent px-3 py-2 font-mono text-[.9375rem] leading-relaxed text-accent-foreground [overflow-wrap:anywhere]">{step.value}</code>}
    <p className="leading-relaxed">{step.detail}</p>
  </>
}

export function Walkthrough({ title, steps }: { title: string; steps: Step[] }) {
  const [index, setIndex] = useState(0)
  const [all, setAll] = useState(false)
  const step = steps[index]
  const last = index === steps.length - 1
  return (
    <figure className="not-prose my-7 rounded-xl border border-border text-base">
      <figcaption className="px-4 pt-4 font-semibold sm:px-5">{title}</figcaption>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b px-4 py-1 text-sm sm:px-5">
        {!all && <div className="flex items-center gap-1">
          <button type="button" disabled={!index} aria-label="Previous step" onClick={() => setIndex(index - 1)} className="grid size-11 place-items-center rounded-md text-primary enabled:hover:bg-accent disabled:opacity-40"><ChevronLeft size={18} /></button>
          <span className="font-mono text-xs tabular-nums">{index + 1} / {steps.length}</span>
          <button type="button" onClick={() => setIndex(last ? 0 : index + 1)} className="flex min-h-11 items-center gap-1 rounded-md px-2 font-medium text-primary hover:bg-accent">{last ? 'Restart' : 'Next step'}{!last && <ChevronRight size={16} />}</button>
        </div>}
        <button type="button" className="min-h-11 text-primary hover:underline" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Step through' : 'Show all'}</button>
      </div>
      {!all && <div aria-live="polite" aria-atomic="true" className="grid gap-3 p-4 sm:p-5">
        <p className="font-medium text-primary">{step.label}</p>
        <Explanation step={step} />
      </div>}
      <ol className={`px-4 py-3 sm:px-5 ${all ? 'divide-y' : 'flex flex-wrap gap-1 border-t'}`}>
        {steps.map((item, i) => <li key={i} className={all ? 'grid gap-2 py-4' : ''}>
          {all ? <><p className="font-medium text-primary">{i + 1}. {item.label}</p><Explanation step={item} /></> :
            <button type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className="inline-flex min-h-11 max-w-full items-baseline gap-2 rounded-md px-2 py-2 text-left text-sm text-muted-foreground hover:bg-muted aria-pressed:bg-accent aria-pressed:font-medium aria-pressed:text-accent-foreground">
              <span className="font-mono text-xs">{i + 1}</span><span>{item.label}</span>
            </button>}
        </li>)}
      </ol>
    </figure>
  )
}
