'use client'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import type { LessonId } from '@/types/content'

interface PrerequisiteBannerProps {
  prerequisites: { id: LessonId; title: string }[]
}

export function PrerequisiteBanner({ prerequisites }: PrerequisiteBannerProps) {
  const { progress, isHydrated } = useProgress()

  if (prerequisites.length === 0) return null

  const incomplete = prerequisites.filter(
    ({ id }) => !progress.lessons[id]?.completed
  )

  if (!isHydrated || !incomplete.length) return null

  return (
    <div className="mb-6 space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        <span className="font-medium">Prerequisites</span>
      </div>
      <ul className="space-y-1 ml-6">
        {incomplete.map(({ id, title }) => (
          <li key={id}>
            <Link href={`/modules/${id}`} className="text-primary underline">
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
