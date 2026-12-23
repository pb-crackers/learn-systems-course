'use client'

import Link from 'next/link'
import { useProgress } from '@/hooks/useProgress'

interface Entry {
  id: string
  title: string
  module: string
}

export function Notebook({ lessons }: { lessons: Entry[] }) {
  const {
    study: { notes },
    isHydrated,
  } = useProgress()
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
      <h1 className="mb-8 font-[family-name:Georgia,serif] text-4xl tracking-tight sm:text-5xl">Notebook</h1>
      {!isHydrated ? (
        <p role="status">Loading notes…</p>
      ) : !entries.length ? (
        <div className="border-t border-border py-6">
          <p className="max-w-prose text-lg leading-relaxed">
            Write a note in a lesson or record a lab prediction. You’ll find both here, alongside your
            observations.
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
          <article key={lesson.id} className="border-t border-border pb-10 pt-6">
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
                <p className="max-w-prose whitespace-pre-wrap text-[1.0625rem] leading-relaxed">
                  {field.value}
                </p>
              </section>
            ))}
          </article>
        ))
      )}
    </div>
  )
}
