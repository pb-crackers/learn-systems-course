import type { QuizQuestion } from './quiz'
import type { ExerciseMode } from './exercises'
import type { LessonProgress } from './progress'
export interface Study {
  cursor: { lessonId: string; section: string; at: number } | null
  lessons: Record<string, LessonProgress>
  attempts: Record<
    string,
    {
      lessonId: string
      questionId: string
      at: number
      correct: boolean
      choice: number
      kind: 'inline' | 'exit' | 'review' | 'explain'
      response?: string
      feedback?: string
    }
  >
  labs: Record<string, { status: 'queued' | 'started' | 'complete'; at: number }>
  checks: Record<string, boolean>
  notes: Record<string, string>
  mode: ExerciseMode | null
}
export type Question = QuizQuestion & { lessonId: string; title: string }
export type UpdateStudy = (update: (prev: Study) => Study) => void
export const fresh: Study = {
  cursor: null,
  lessons: {},
  attempts: {},
  labs: {},
  checks: {},
  notes: {},
  mode: null,
}
