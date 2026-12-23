'use client'

import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import type { Question } from '@/types/study'

interface Message {
  role: 'assistant' | 'user'
  content: string
}

interface Grade {
  correct: boolean
  feedback: string
}

export function useTutor({ lessonId, id: questionId }: Question) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  async function ask(answer: string, messages?: Message[]): Promise<Grade | undefined> {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, questionId, answer, messages }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60_000)]),
      })
      const result = await response.json()
      if (!response.ok || typeof result?.correct !== 'boolean' || typeof result.feedback !== 'string' || !result.feedback.trim()) {
        setError(typeof result?.error === 'string' && result.error ? result.error : 'The tutor could not respond. Try again.')
        return
      }
      if (!controller.signal.aborted) return result
    } catch {
      if (!controller.signal.aborted) setError('The tutor is unavailable. Check your connection and try again.')
    } finally {
      request.current = null
      setPending(false)
    }
  }
  return { ask, pending, error }
}

export function TutorNotice() {
  return <p className="text-sm leading-relaxed text-muted-foreground">Answers and chat are sent to Cloudflare Workers AI. Its feedback can be mistaken.</p>
}

export function FollowUp({ question, answer, feedback }: { question: Question; answer: string; feedback: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const { ask, pending, error } = useTutor(question)
  const input = useRef<HTMLInputElement>(null)

  return (
    <form className="mt-8 border-t border-border pt-5" onSubmit={async event => {
      event.preventDefault()
      if (!draft.trim() || pending) return
      const conversation: Message[] = [...messages, { role: 'user', content: draft.trim() }]
      const context: Message[] = [{ role: 'assistant', content: feedback }, ...conversation]
      const result = await ask(answer, context.slice(-10).map(m => ({ ...m, content: m.content.slice(0, 3000) })))
      if (result) {
        setMessages([...conversation, { role: 'assistant', content: result.feedback }])
        setDraft('')
        input.current?.focus()
      }
    }}>
      <div role="log" aria-label="Follow-up conversation">
        {messages.map((message, i) => (
          <div key={i} className="mb-5">
            <p className="mb-1 text-sm font-semibold text-primary">{message.role === 'assistant' ? 'Tutor' : 'You'}</p>
            <p className="whitespace-pre-wrap text-lg leading-relaxed">{message.content}</p>
          </div>
        ))}
      </div>
      <label htmlFor="follow-up" className="font-medium">Ask a follow-up</label>
      <div className="my-2 flex gap-2">
        <input id="follow-up" ref={input} readOnly={pending} maxLength={3000} value={draft} onChange={e => setDraft(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base focus-visible:outline-primary" />
        <button disabled={pending || !draft.trim()} className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md bg-primary text-primary-foreground disabled:opacity-50" aria-label="Send follow-up"><Send className="size-5" /></button>
      </div>
      <TutorNotice />
      {pending && <p role="status" className="mt-3">Waiting for the tutor…</p>}
      {error && <p role="alert" className="mt-3">{error}</p>}
    </form>
  )
}
