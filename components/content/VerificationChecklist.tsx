'use client'

import { Check } from 'lucide-react'
import { useLab } from './useLab'
import { NoteField } from './LessonNote'

interface ChecklistItem {
  id: string
  label: string
  hint?: string
}

interface VerificationChecklistProps {
  items: ChecklistItem[]
  title?: string
}

export function VerificationChecklist({ items, title = 'Verification' }: VerificationChecklistProps) {
  const { lessonId, status, isHydrated, setStatus, isChecked, setChecked } = useLab()
  const count = items.filter(item => isChecked(`check:${item.id}`)).length
  const built = status === 'complete'
  return (
    <section id="lab-results" className="not-prose my-6 scroll-mt-24 space-y-4 border-t border-border pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-lg font-semibold">{title}</h4>
        {isHydrated && <span className="font-mono text-sm text-muted-foreground" role="status">{count} / {items.length}</span>}
      </div>
      <p>Run the experiment on your computer. Check each result against what you see there.</p>
      <ul className="divide-y divide-border">
        {items.map(item => {
          const key = `check:${item.id}`
          return (
            <li key={item.id} className="py-1">
              <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-primary"
                  disabled={!isHydrated}
                  checked={isChecked(key)}
                  onChange={event => setChecked(key, event.target.checked)}
                />
                {item.label}
              </label>
              {item.hint && (
                <details className="ml-8 text-sm">
                  <summary className="min-h-11 cursor-pointer py-3 text-primary hover:underline">Hint</summary>
                  <p className="pb-3 leading-relaxed text-muted-foreground">{item.hint}</p>
                </details>
              )}
            </li>
          )
        })}
      </ul>
      <NoteField noteId={`${lessonId}:observation`} label="Observations · What matched your prediction? What differed?" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {built ? (
          <>
            <span role="status" className="inline-flex items-center gap-2 font-medium"><Check className="size-5" /> Built</span>
            <button type="button" className="min-h-11 text-primary hover:underline" onClick={() => setStatus('started')}>Reopen lab</button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!isHydrated || count !== items.length}
              onClick={() => setStatus('complete')}
              className="min-h-11 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground enabled:hover:opacity-90 disabled:opacity-50"
            >Mark as built</button>
            {count !== items.length && <p className="text-sm text-muted-foreground">Confirm each result first.</p>}
          </>
        )}
      </div>
    </section>
  )
}
