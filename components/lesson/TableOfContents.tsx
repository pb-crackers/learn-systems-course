'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { useProgress } from '@/hooks/useProgress'
import { cn } from '@/lib/utils'

interface TocEntry {
  id: string
  text: string
  nested: boolean
}

export function TableOfContents({ lessonId }: { lessonId: string }) {
  const { isHydrated, study, updateStudy } = useProgress()
  const resume = useEffectEvent(() => study.cursor?.lessonId === lessonId ? study.cursor.section : null)
  const remember = useEffectEvent((section: string) => {
    if (study.cursor?.lessonId === lessonId && study.cursor.section === section) return
    const at = Date.now()
    updateStudy(prev => ({ ...prev, cursor: { lessonId, section, at } }))
  })
  const [entries, setEntries] = useState<TocEntry[]>([])
  const [active, setActive] = useState('')

  useEffect(() => {
    if (!isHydrated) return
    const article = document.getElementById('lesson')!.closest('article')!
    const sections = Array.from(article.querySelectorAll<HTMLElement>('#lesson, h2[id], h3[id], [data-inline-check], #exit-check'))
    const toc: TocEntry[] = []
    let heading = 'lesson'
    const parents = new Map<string, string>()
    for (const el of sections) {
      if (!el.hasAttribute('data-inline-check')) {
        heading = el.id
        if (heading !== 'lesson') toc.push({
          id: heading,
          text: el.id === 'exit-check' ? 'Exit check' : el.textContent ?? '',
          nested: el.tagName === 'H3',
        })
      }
      parents.set(el.id, heading)
    }
    setEntries(toc)

    let current = ''
    function save(section: string) {
      if (current === section) return
      current = section
      setActive(parents.get(section) ?? '')
      if (!['#lab', '#notes'].includes(window.location.hash)) remember(section)
    }

    function readPosition() {
      let section = 'lesson'
      for (const el of sections) {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.33) break
        section = el.id
      }
      save(section)
    }
    function followLink() {
      const target = window.location.hash.slice(1)
      if (parents.has(target)) save(target)
      else readPosition()
    }
    const saved = resume()
    if (saved && !window.location.hash && !window.location.search && !window.scrollY && parents.has(saved)) {
      document.getElementById(saved)?.scrollIntoView({ block: 'start' })
      save(saved)
    } else {
      followLink()
    }
    let timer: number | undefined
    function scroll() {
      window.clearTimeout(timer)
      timer = window.setTimeout(readPosition, 180)
    }
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('hashchange', followLink)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('hashchange', followLink)
    }
  }, [isHydrated, lessonId])

  return (
    <nav aria-label="Table of contents" className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto text-sm">
      {entries.length > 0 && <p className="mb-3 font-medium">On this page</p>}
      {entries.map(entry => (
        <a key={entry.id} href={`#${entry.id}`} aria-current={active === entry.id ? 'location' : undefined}
          className={cn('block border-l py-1.5 pl-3 hover:text-foreground', entry.nested && 'pl-6',
            active === entry.id ? 'border-primary font-medium text-primary' : 'border-border text-muted-foreground')}>
          {entry.text}
        </a>
      ))}
    </nav>
  )
}
