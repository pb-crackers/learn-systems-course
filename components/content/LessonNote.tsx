'use client'

import Link from 'next/link'
import { useProgress } from '@/hooks/useProgress'

export function NoteField({ noteId, label }: { noteId: string; label: string }) {
  const { study, updateStudy, isHydrated } = useProgress()
  const value = study.notes[noteId] ?? ''
  return (
    <label className="block text-base font-medium">
      {label}
      <textarea
        className="mt-2 block min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 font-normal leading-relaxed caret-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
        rows={3}
        disabled={!isHydrated}
        value={value}
        maxLength={16000}
        onChange={event => {
          const text = event.target.value
          updateStudy(prev => ({ ...prev, notes: { ...prev.notes, [noteId]: text } }))
        }}
      />
      {value.length >= 15500 && (
        <span className="text-sm font-normal text-muted-foreground" role="status">{16000 - value.length} characters left</span>
      )}
    </label>
  )
}

export function LessonNote({ lessonId }: { lessonId: string }) {
  return (
    <section id="notes" className="not-prose my-8 scroll-mt-24 border-t border-border pt-6">
      <NoteField noteId={lessonId} label="Lesson notes" />
      <Link className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline" href="/notebook">
        Open notebook
      </Link>
    </section>
  )
}
