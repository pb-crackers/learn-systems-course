export type LessonId = string  // e.g., "01-linux-fundamentals/01-how-computers-work"

export interface LessonProgress {
  completed: boolean
  completedAt?: string  // ISO date string
  exercisesCompleted: string[]  // exercise IDs completed within this lesson
  quizPassed?: boolean
  quizPassedAt?: string
  quizAttempts?: number
}

export interface ProgressState {
  lessons: Record<LessonId, LessonProgress>
  version: number
}

