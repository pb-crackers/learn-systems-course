'use client'

import { useRef, useState } from 'react'
import { Settings } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'

export function SidebarFooter() {
  const dialog = useRef<HTMLDialogElement>(null)
  const { resetProgress, isHydrated } = useProgress()
  const [state, setState] = useState<'idle' | 'resetting' | 'failed' | 'done'>('idle')
  const busy = state === 'resetting'

  async function reset() {
    setState('resetting')
    setState(await resetProgress() ? 'done' : 'failed')
  }

  return (
    <>
      <button type="button" aria-label="Progress settings" onClick={() => { setState('idle'); dialog.current?.showModal() }} className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground lg:absolute lg:right-3 lg:bottom-2">
        <Settings size={17} />
      </button>
      <dialog ref={dialog} aria-labelledby="reset-title" onCancel={event => { if (busy) event.preventDefault() }} className="m-auto w-[min(26rem,92vw)] rounded-lg border bg-card p-6 text-foreground shadow-xl backdrop:bg-black/45">
        <h2 id="reset-title" className="font-serif text-2xl">Reset progress</h2>
        <p className="my-4 leading-relaxed">This permanently clears your reading progress, answers, reviews and lab progress across devices. Your notes stay in your notebook.</p>
        <p role="status" className="text-sm font-medium">
          {state === 'failed' && 'Progress wasn’t reset. Connect to the internet, finish syncing and resolve any conflicts before trying again.'}
          {state === 'done' && 'Progress reset. Your notes were kept.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm font-medium">
          <button autoFocus type="button" disabled={busy} onClick={() => dialog.current?.close()} className="min-h-11 rounded-md border px-4 hover:bg-muted">{state === 'done' ? 'Close' : 'Cancel'}</button>
          {state !== 'done' && <button type="button" disabled={!isHydrated || busy} onClick={reset} className="min-h-11 rounded-md border border-destructive px-4 text-destructive hover:bg-destructive/10 disabled:opacity-60">{busy ? 'Resetting…' : 'Reset on all devices'}</button>}
        </div>
      </dialog>
    </>
  )
}
