'use client'
import { createContext, useCallback, useEffect, useReducer, useState, type ReactNode } from 'react'
import type { ProgressState } from '@/types/progress'
import type { Study, UpdateStudy } from '@/types/study'
import { StudySync, type Status } from '@/lib/sync'

interface ProgressContextValue {
  progress: ProgressState
  isHydrated: boolean
  study: Study
  updateStudy: UpdateStudy
  status: Status
  retry: () => void
  markLessonComplete: (id: string) => void
  markQuizPassed: (id: string) => void
  resetProgress: () => Promise<boolean>
  preferredMode: Study['mode']
  setPreferredMode: (mode: Study['mode']) => void
}
export const ProgressContext = createContext<ProgressContextValue | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const [sync] = useState(() => new StudySync(refresh))
  useEffect(() => {
    void sync.init()
    const retry = () => {
      void sync.flush()
    }
    window.addEventListener('online', retry)
    window.addEventListener('focus', retry)
    return () => {
      sync.stop()
      window.removeEventListener('online', retry)
      window.removeEventListener('focus', retry)
    }
  }, [sync])
  const mark = useCallback(
    (id: string, quiz: boolean) =>
      sync.update((state) => {
        const prior = state.lessons[id] ?? { completed: false, exercisesCompleted: [] }
        if (quiz ? prior.quizPassed : prior.completed) return state
        const now = new Date().toISOString()
        const lesson = quiz
          ? { ...prior, quizPassed: true, quizPassedAt: now }
          : { ...prior, completed: true, completedAt: now }
        return { ...state, lessons: { ...state.lessons, [id]: lesson } }
      }),
    [sync],
  )
  const markLessonComplete = useCallback((id: string) => mark(id, false), [mark])
  const markQuizPassed = useCallback((id: string) => mark(id, true), [mark])
  const study = sync.current
  const setPreferredMode = useCallback((mode: Study['mode']) => sync.update((s) => ({ ...s, mode })), [sync])
  return (
    <ProgressContext.Provider
      value={{
        study,
        updateStudy: sync.update,
        progress: { version: 3, lessons: study.lessons },
        isHydrated: sync.ready,
        status: sync.status,
        retry: () => void sync.flush(),
        resetProgress: () => sync.flush(true),
        preferredMode: study.mode,
        setPreferredMode,
        markLessonComplete,
        markQuizPassed,
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}
