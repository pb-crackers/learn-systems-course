'use client'

import Link from 'next/link'
import Markdown from 'react-markdown'
import { useState } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Drawing } from '@/components/layout/Drawing'
import { SyncStatus } from '@/components/progress/SyncStatus'
import { NoteField } from '@/components/content/LessonNote'
import { useProgress } from '@/hooks/useProgress'

function NoteBody({ text }: { text: string }) {
  return (
    <div className="note-copy mt-2 max-w-prose text-[1.0625rem]">
      <Markdown components={{ img: ({ alt }) => <span>{alt}</span> }}>{text}</Markdown>
    </div>
  )
}

interface Entry {
  id: string
  title: string
  module: string
}

export function Notebook({ lessons }: { lessons: Entry[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  const {
    study: { notes },
    isHydrated,
    updateStudy,
  } = useProgress()
  const pages = Object.keys(notes).filter(key => key.startsWith('page:') && notes[key].trim()).sort().reverse()
  function remove(id: string) {
    if (!window.confirm('Delete this note from your notebook on all devices?')) return
    updateStudy(prev => {
      const notes = { ...prev.notes }
      delete notes[id]
      return { ...prev, notes }
    })
  }
  const entries = lessons.flatMap((lesson) => {
    const { id } = lesson
    const fields = [
      { label: 'Lesson notes', value: notes[id], anchor: 'notes' },
      { label: 'Prediction', value: notes[`${id}:prediction`], anchor: 'lab' },
      { label: 'Observations', value: notes[`${id}:observation`], anchor: 'lab' },
      ...Object.entries(notes)
        .filter(([key]) => key.startsWith(`${id}:`) && key.includes(':conflict:'))
        .map(([key, value]) => ({
          label: `Recovered ${key.slice(id.length + 1).split(':conflict:')[0] || 'note'} · ${key.split(':').pop()}`,
          value,
          anchor: key.startsWith(`${id}:conflict:`) ? 'notes' : 'lab',
        })),
    ].filter((field) => field.value?.trim())
    return fields.length ? [{ lesson, fields }] : []
  })
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 [overflow-wrap:anywhere] sm:px-8 sm:py-14">
      <header className="draft-title">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Notebook</h1>
        <Drawing subject="notes" />
      </header>
      <div className="my-6 flex items-center justify-between gap-4">
        <h2 className="font-serif text-2xl">Personal notes</h2>
        {!editing && <button className="ink-button" disabled={!isHydrated} onClick={() => setEditing(`page:${Date.now()}:${crypto.randomUUID()}`)}>
          <Plus size={18} /> New note
        </button>}
      </div>
      {editing && (
        <section className="paper mb-6 p-4 sm:p-6" key={editing}>
          <NoteField noteId={editing} label="Personal note" writing="personal" />
          <div className="mt-4 flex items-center justify-between">
            <SyncStatus />
            <button className="ink-button" onClick={() => setEditing(null)}><Check size={17} /> Done</button>
          </div>
        </section>
      )}
      {!editing && isHydrated && !pages.length && <p className="text-muted-foreground">Use New note for ideas and questions that don’t belong to a lesson.</p>}
      {pages.map(id => id === editing ? null : (
        <article key={id} className="paper mb-4 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {id.includes(':conflict:') && 'Recovered · '}
              {new Date(Number(id.split(':')[1])).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
            </span>
            <div className="flex">
              <button className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-primary hover:underline" onClick={() => setEditing(id)}><Pencil size={15} /> Edit</button>
              <button className="grid size-11 place-items-center text-muted-foreground hover:text-destructive" onClick={() => remove(id)} aria-label="Delete note"><Trash2 size={16} /></button>
            </div>
          </div>
          <NoteBody text={notes[id]} />
        </article>
      ))}
      <h2 className="mb-4 mt-10 font-serif text-2xl">Lessons and labs</h2>
      {!isHydrated ? (
        <p role="status">Loading notes…</p>
      ) : !entries.length ? (
        <div className="border-t border-border py-6">
          <p className="max-w-prose text-lg leading-relaxed">
            Open Notes while reading a lesson. Your page will appear here alongside lab predictions and observations.
          </p>
          <Link
            href="/course"
            className="mt-3 inline-flex min-h-11 items-center font-medium text-primary hover:underline"
          >
            Browse lessons
          </Link>
        </div>
      ) : (
        entries.map(({ lesson, fields }) => (
          <article key={lesson.id} className="paper mb-5 p-5 sm:p-7">
            <h2 className="font-[family-name:Georgia,serif] text-2xl leading-tight sm:text-3xl">
              <Link className="hover:text-primary hover:underline" href={`/modules/${lesson.id}`}>
                {lesson.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{lesson.module}</p>
            {fields.map((field) => (
              <section key={field.label} className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <h3 className="font-medium">{field.label}</h3>
                  <Link
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline"
                    href={`/modules/${lesson.id}#${field.anchor}`}
                  >
                    {field.anchor === 'notes' ? 'Edit in lesson' : 'Edit in lab'}
                  </Link>
                </div>
                {field.anchor === 'notes' ? <NoteBody text={field.value} /> : (
                  <p className="max-w-prose whitespace-pre-wrap text-[1.0625rem] leading-relaxed">{field.value}</p>
                )}
              </section>
            ))}
          </article>
        ))
      )}
    </div>
  )
}
