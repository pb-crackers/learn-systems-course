'use client'
import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import type { LessonId } from '@/types/content'
import { cn } from '@/lib/utils'

interface PrerequisiteBannerProps {
  prerequisites: LessonId[]
}

export function PrerequisiteBanner({ prerequisites }: PrerequisiteBannerProps) {
  const { progress, isHydrated } = useProgress()

  if (prerequisites.length === 0) return null

  const incomplete = prerequisites.filter(
    (id) => !progress.lessons[id]?.completed
  )

  if (!isHydrated || !incomplete.length) return null

  return (
    <div className={cn(
      'rounded-lg border px-4 py-3 mb-6 text-sm space-y-2',
      isHydrated && incomplete.length > 0
        ? 'border-amber-500/30 bg-amber-500/5'
        : 'border-border bg-muted/30'  // not yet hydrated
    )}>
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        <span className="font-medium">Prerequisites</span>
      </div>
      <ul className="space-y-1 ml-6">
        {incomplete.map(id => (
          <li key={id}>
            <Link href={`/modules/${id}`} className="text-primary underline">
              {id.split('/').pop()?.replace(/^\d+-/, '').replaceAll('-', ' ')}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
