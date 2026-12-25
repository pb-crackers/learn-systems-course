'use client'

import Link from 'next/link'
import { Bookmark, ArrowRight } from 'lucide-react'
import { Drawing } from '@/components/layout/Drawing'
import { useProgress } from '@/hooks/useProgress'

interface Lab {
  id: string
  title: string
  lesson: string
  module: string
  prerequisites: { id: string; name: string }[]
}

function WorkbenchEntry({ lab }: { lab: Lab }) {
  const { study } = useProgress()
  const { id, title, lesson, prerequisites } = lab
  const { status } = study.labs[id]
  const prediction = study.notes[`${id}:prediction`]
  const observation = study.notes[`${id}:observation`]
  return (
    <article className="border-t border-border pb-8 pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h3 className="max-w-prose flex-1 basis-72 font-[family-name:Georgia,serif] text-2xl leading-tight">{title}</h3>
        <span className="font-mono text-sm text-amber-800 dark:text-amber-400">
          {status === 'complete' ? 'Built' : status === 'started' ? 'In progress' : 'Queued'}
        </span>
      </div>
      <Link className="mt-1 inline-flex min-h-11 items-center text-sm text-muted-foreground hover:underline" href={`/modules/${id}`}>
        Lesson: {lesson}
      </Link>
      {prerequisites.length > 0 && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-3 text-primary hover:underline">Prerequisites</summary>
          <ul className="pl-4">
            {prerequisites.map(({ id, name }) => (
              <li key={id}><Link className="inline-flex min-h-11 items-center text-primary hover:underline" href={`/modules/${id}`}>{name}</Link></li>
            ))}
          </ul>
        </details>
      )}
      {prediction?.trim() && <p className="my-3 max-w-prose whitespace-pre-wrap leading-relaxed"><strong className="font-medium">Prediction: </strong>{prediction}</p>}
      {observation?.trim() && <p className="my-3 max-w-prose whitespace-pre-wrap leading-relaxed"><strong className="font-medium">Observations: </strong>{observation}</p>}
      <Link href={`/modules/${id}#lab`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90">
        {status === 'started' ? 'Resume lab' : status === 'complete' ? 'Review lab' : 'Open lab'}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  )
}

export function Workbench({ labs }: { labs: Lab[] }) {
  const { study, updateStudy, isHydrated } = useProgress()
  const saved = labs.filter(lab => study.labs[lab.id]).sort((a, b) => study.labs[b.id].at - study.labs[a.id].at)
  const queue = saved.filter(lab => study.labs[lab.id].status !== 'complete')
  const built = saved.filter(lab => study.labs[lab.id].status === 'complete')

  function queueLab(id: string) {
    const at = Date.now()
    updateStudy(prev => prev.labs[id] ? prev : {
      ...prev, labs: { ...prev.labs, [id]: { status: 'queued', at } },
    })
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 [overflow-wrap:anywhere] sm:px-8 sm:py-14">
      <header className="draft-title">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Labs</h1>
        <Drawing subject="labs" />
      </header>
      {!isHydrated ? <p role="status" className="mt-6">Loading workbench…</p> : (
        <>
          <section className="mt-8" id="workbench">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Your workbench</h2>
              <Link href="/notebook" className="inline-flex min-h-11 items-center gap-2 text-sm text-primary hover:underline">Open notebook <ArrowRight size={16} /></Link>
            </div>
            {queue.length === 0 && (
              <p className="max-w-prose border-t border-border pt-4 text-[1.0625rem] leading-relaxed text-muted-foreground">
                {built.length ? 'No labs in progress. Choose another experiment below.' : 'Save a lab here or from a lesson. When you’re at your computer, pick up with your prediction and checklist.'}
              </p>
            )}
            {queue.map(lab => <WorkbenchEntry key={lab.id} lab={lab} />)}
          </section>
          {built.length > 0 && (
            <details className="mt-6">
              <summary className="min-h-11 cursor-pointer py-2 font-medium hover:text-primary">Built ({built.length})</summary>
              {built.map(lab => <WorkbenchEntry key={lab.id} lab={lab} />)}
            </details>
          )}
          <section className="mt-10" aria-labelledby="catalog">
            <h2 id="catalog" className="mb-4 font-[family-name:Georgia,serif] text-3xl">All labs</h2>
            <ul className="divide-y divide-border border-y border-border">
              {labs.map(({ id, title, module }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-x-6 py-3">
                  <Link href={`/modules/${id}#lab`} className="min-w-0 flex-1 basis-72 py-1 text-[1.0625rem] font-medium hover:text-primary hover:underline">
                    {title}
                    <span className="mt-1 block text-sm font-normal text-muted-foreground">{module}</span>
                  </Link>
                  {study.labs[id] ? (
                    <span className="py-2 text-sm text-muted-foreground" role="status">
                      {study.labs[id].status === 'complete' ? 'Built' : 'On workbench'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"
                      onClick={() => queueLab(id)}
                      aria-label={`Save for computer: ${title}`}
                    >
                      <Bookmark aria-hidden="true" className="size-4" /> Save for computer
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
