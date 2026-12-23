'use client'

import Link from 'next/link'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import type { Module } from '@/types/content'
import { useProgress } from '@/hooks/useProgress'

export function CourseMap({ modules }: { modules: Module[] }) {
  const { study, isHydrated } = useProgress()
  return (
    <ol className="divide-y border-y">
      {modules.map(mod => {
        if (!mod.lessons.length) return null
        const read = isHydrated ? mod.lessons.filter(lesson => study.lessons[lesson.id]?.completed).length : null
        return (
          <li key={mod.slug}>
            <Link href={`/modules/${mod.slug}`} prefetch={false} className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 gap-y-1 py-5 hover:bg-muted/50 sm:grid-cols-[auto_1fr_auto_auto] sm:gap-x-6">
              <span className="font-mono text-sm text-primary">{String(mod.order).padStart(2, '0')}</span>
              <span className="font-serif text-xl leading-tight group-hover:text-primary sm:text-2xl">{mod.title}</span>
              <span className="col-start-2 row-start-2 font-mono text-xs text-muted-foreground sm:col-start-auto sm:row-start-auto">
                {read ? `${read} of ${mod.lessons.length} read` : `${mod.lessons.length} ${mod.lessons.length === 1 ? 'lesson' : 'lessons'}`}
              </span>
              <ArrowUpRight className="self-center text-primary" size={17} />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

export function LessonIndex({ mod }: { mod: Module }) {
  const { study, isHydrated } = useProgress()
  return (
    <ol className="divide-y border-y">
      {mod.lessons.map(({ id, frontmatter }, index) => {
        const progress = isHydrated ? study.lessons[id] : undefined
        const status = [progress?.completed && 'Read', progress?.quizPassed && 'Checked', isHydrated && study.labs[id]?.status === 'complete' && 'Built'].filter(Boolean)
        return (
          <li key={id}>
            <Link className="group flex items-baseline gap-3 py-6 hover:bg-muted/50 sm:gap-6" href={`/modules/${id}`} prefetch={false}>
              <span className="font-mono text-sm text-primary">{String(index + 1).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-2xl leading-tight group-hover:text-primary">{frontmatter.title}</h2>
                <p className="mt-2 max-w-[66ch] text-base leading-relaxed text-muted-foreground">{frontmatter.description}</p>
                {status.length > 0 && <p className="mt-2 font-mono text-xs text-primary">{status.join(' · ')}</p>}
              </div>
              <ChevronRight className="shrink-0 self-center text-primary" size={18} />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
