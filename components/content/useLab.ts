'use client'

import { useParams } from 'next/navigation'
import { useProgress } from '@/hooks/useProgress'
import type { Study } from '@/types/study'

export function useLab() {
  const { moduleSlug, lessonSlug } = useParams<{ moduleSlug: string; lessonSlug: string }>()
  const lessonId = `${moduleSlug}/${lessonSlug}`
  const { study, updateStudy, isHydrated } = useProgress()
  const status = study.labs[lessonId]?.status

  function setStatus(next: Study['labs'][string]['status']) {
    const at = Date.now()
    updateStudy(prev => {
      const current = prev.labs[lessonId]?.status
      if (current === next || (current && next === 'queued')) return prev
      return { ...prev, labs: { ...prev.labs, [lessonId]: { status: next, at } } }
    })
  }

  function setChecked(item: string, checked: boolean) {
    const at = Date.now()
    updateStudy(prev => ({
      ...prev,
      checks: { ...prev.checks, [`${lessonId}:${item}`]: checked },
      labs: {
        ...prev.labs,
        [lessonId]: {
          status: checked && prev.labs[lessonId]?.status === 'complete' ? 'complete' : 'started',
          at,
        },
      },
    }))
  }

  return {
    lessonId, isHydrated, status, setStatus, setChecked,
    isChecked: (item: string) => Boolean(study.checks[`${lessonId}:${item}`]),
  }
}
