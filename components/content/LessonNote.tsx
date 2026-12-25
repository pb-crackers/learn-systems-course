'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, NotebookPen, X } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SyncStatus } from '@/components/progress/SyncStatus'
import { useProgress } from '@/hooks/useProgress'

// Load the rich editor only when the notebook or lesson panel is opened.
const MarkdownEditor = dynamic(() => import('./MarkdownEditor'), { ssr: false, loading: () => <p role="status">Opening notes…</p> })

export function NoteField({ noteId, label, writing }: { noteId: string; label: string; writing?: 'personal' | 'lesson' }) {
  const { study, updateStudy, isHydrated } = useProgress()
  if (writing) return isHydrated ? <MarkdownEditor key={noteId} noteId={noteId} label={label} personal={writing === 'personal'} /> : null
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

export function LessonNote({ lessonId, title }: { lessonId: string; title: string }) {
  const [open, setOpen] = useState(false)
  const [wide, setWide] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const { isHydrated, study } = useProgress()
  useEffect(() => {
    const media = window.matchMedia('(min-width: 52rem) and (max-width: 63.999rem), (min-width: 68rem)')
    const resize = () => setWide(media.matches)
    const follow = () => setOpen(location.hash === '#notes')
    resize()
    follow()
    media.addEventListener('change', resize)
    window.addEventListener('hashchange', follow)
    return () => {
      media.removeEventListener('change', resize)
      window.removeEventListener('hashchange', follow)
    }
  }, [])
  function close() {
    setOpen(false)
    if (location.hash === '#notes') history.replaceState(history.state, '', location.pathname + location.search)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }
  const editor = <>
    <NoteField noteId={lessonId} label={title} writing="lesson" />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <SyncStatus />
      <Link href="/notebook" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">Open notebook <ArrowUpRight size={16} /></Link>
    </div>
  </>
  return (
    <>
      <button ref={trigger} type="button" className="ink-button note-trigger" aria-expanded={open}
        disabled={!isHydrated} hidden={open} onClick={() => setOpen(true)}>
        <NotebookPen size={19} /> Notes
        {study.notes[lessonId]?.trim() && <span aria-label="Contains notes" className="size-2 rounded-full bg-current" />}
      </button>
      {wide ? open && (
        <aside className="note-rail" aria-label="Lesson notes" onKeyDown={event => { if (event.key === 'Escape') close() }}>
          <div className="paper sticky top-6 grid gap-3 p-4">
            <div className="flex items-center justify-between gap-2 border-b pb-2">
              <h2 className="flex items-center gap-2 font-serif text-xl"><NotebookPen size={18} className="text-primary" /> Lesson notes</h2>
              <button aria-label="Close notes" className="grid size-10 place-items-center hover:text-primary" onClick={close}><X size={19} /></button>
            </div>
            {editor}
          </div>
        </aside>
      ) : (
        <Sheet open={open} onOpenChange={next => next ? setOpen(true) : close()}>
          <SheetContent side="bottom" className="max-h-[83dvh] overflow-auto rounded-t-2xl bg-card p-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetTitle className="flex items-center gap-2 font-serif text-2xl"><NotebookPen size={20} className="text-primary" /> Lesson notes</SheetTitle>
            {editor}
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
