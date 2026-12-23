'use client'
import { CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useProgress } from '@/hooks/useProgress'
import type { LessonId } from '@/types/content'

interface MarkCompleteButtonProps {
  lessonId: LessonId
}

export function MarkCompleteButton({ lessonId }: MarkCompleteButtonProps) {
  const { progress, markLessonComplete, isHydrated } = useProgress()
  const isComplete = progress.lessons[lessonId]?.completed === true

  if (!isHydrated) return null  // Prevent hydration flash

  return (
    <div className="mt-8" role="status">
      <Button
        onClick={() => !isComplete && markLessonComplete(lessonId)}
        variant={isComplete ? 'outline' : 'default'}
        className="h-11 gap-2 px-5 disabled:opacity-100"
        disabled={isComplete}
      >
        <CheckCircle2 className="h-4 w-4" />
        {isComplete ? 'Reading complete' : 'Finish reading'}
      </Button>
    </div>
  )
}
