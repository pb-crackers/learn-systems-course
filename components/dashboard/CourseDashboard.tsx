'use client'

import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BookOpenCheck, Layers, SquareTerminal } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import { dueCount } from '@/lib/review'
import type { Lesson, Module } from '@/types/content'
import type { Study } from '@/types/study'
import { EvaluationPlate } from './EvaluationPlate'
import { CourseMap } from './CourseMap'
import { currentQuestion } from './questions'

const firstLesson = '00-origins/01-from-source-to-silicon'

function nextReading(lessons: Lesson[], study: Study) {
  const cursor = lessons.findIndex(lesson => lesson.id === study.cursor?.lessonId)
  const start = cursor < 0 ? 0 : cursor
  for (let offset = 0; offset < lessons.length; offset++) {
    const lesson = lessons[(start + offset) % lessons.length]
    if (!study.lessons[lesson.id]?.completed || !study.lessons[lesson.id]?.quizPassed) return lesson
  }
}

function latestEvidence(study: Study, lessons: Lesson[]) {
  let at = -1
  let evidence: { lesson: Lesson; label: string; href: string } | undefined
  for (const lesson of lessons) {
    const lab = study.labs[lesson.id]
    if (lab?.status === 'complete' && lab.at > at) {
      at = lab.at
      evidence = { lesson, label: 'You confirmed the lab result', href: `/modules/${lesson.id}#lab` }
    }
  }
  for (const attempt of Object.values(study.attempts)) {
    if (!attempt.correct || attempt.at <= at) continue
    const lesson = lessons.find(item => item.id === attempt.lessonId)
    if (!lesson) continue
    at = attempt.at
    const label = {
      inline: 'You answered a reading check correctly',
      exit: 'You answered an exit question correctly',
      review: 'You answered a review question correctly',
      explain: 'You explained an answer correctly',
    }[attempt.kind]
    evidence = { lesson, label, href: `/modules/${lesson.id}` }
  }
  return evidence
}

export function CourseDashboard({ modules }: { modules: Module[] }) {
  const { study, isHydrated } = useProgress()
  if (!isHydrated) {
    return <p role="status" className="mx-auto max-w-6xl p-8 text-muted-foreground">Finding your place…</p>
  }

  const lessons = modules.flatMap(mod => mod.lessons)
  const lesson = nextReading(lessons, study)
  const resume = lesson && study.cursor?.lessonId === lesson.id
  const checking = lesson && study.lessons[lesson.id]?.completed && !study.lessons[lesson.id]?.quizPassed
  const section = checking ? 'exit-check' : resume && study.cursor?.section
  const due = dueCount(study)
  const queued = Object.values(study.labs).filter(lab => lab.status !== 'complete').length
  const evidence = latestEvidence(study, lessons)
  const openLabs = queued > 0 && !due
  const href = lesson ? `/modules/${lesson.id}${section ? `#${encodeURIComponent(section)}` : ''}` : openLabs ? '/labs' : '/practice'
  const question = lesson ? currentQuestion(lesson) : openLabs ? 'What can you build next?' : 'What can you recall?'

  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-6 pb-16 sm:px-10 sm:pt-10 xl:px-14">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/45 pb-3">
        <span className="font-serif text-2xl tracking-tight">Today</span>
        {lesson && <Link href={`/modules/${lesson.moduleSlug}`} className="font-mono text-xs text-muted-foreground hover:text-primary hover:underline">{lesson.frontmatter.module} · Lesson {String(lesson.frontmatter.order).padStart(2, '0')}</Link>}
      </div>
      <section className="grid items-center gap-9 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] md:py-12 xl:gap-16 xl:py-16">
        <div>
          <h1 className={`font-serif leading-[1.03] tracking-[-0.04em] ${question.length > 36 ? 'text-4xl sm:text-5xl xl:text-6xl' : 'text-5xl sm:text-6xl xl:text-7xl'}`}>
            {lesson?.id === firstLesson ? <>How does <em>code</em> run?</> : question}
          </h1>
          <p className="mt-5 max-w-[42ch] text-[1.075rem] leading-relaxed text-muted-foreground sm:text-lg">
            {lesson?.id === firstLesson ? 'Follow a line of TypeScript from source text to CPU instructions. Then build a tiny interpreter of your own.' : lesson ? lesson.frontmatter.description : 'You’ve read every published lesson. Revisit a question or put a saved experiment to work.'}
          </p>
          <Link href={href} prefetch={false} className="mt-7 inline-flex min-h-12 max-w-full items-center gap-4 rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground hover:bg-primary/90">
            <span>{lesson ? checking ? 'Finish exit check' : resume ? 'Resume lesson' : 'Begin lesson' : openLabs ? 'Continue saved labs' : 'Open review'}</span><ArrowRight size={18} className="shrink-0" />
          </Link>
        </div>
        <EvaluationPlate />
      </section>
      {evidence && (
        <Link href={evidence.href} className="flex items-center gap-3 border-t py-5 hover:text-primary">
          <BookOpenCheck className="shrink-0 text-primary" size={21} />
          <span className="flex-1">{evidence.label} in <strong className="font-semibold">{evidence.lesson.frontmatter.title}</strong>.</span>
          <ArrowUpRight size={18} />
        </Link>
      )}
      <div className="grid divide-y border-y border-foreground/35 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <Link href="/practice" prefetch={false} className="group py-6 sm:pr-8">
          <h2 className="flex items-center gap-3 font-serif text-2xl group-hover:text-primary"><Layers size={20} className="text-primary" />Daily review<ArrowUpRight size={17} className="ml-auto text-primary" /></h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{due ? `${due} ${due === 1 ? 'prompt' : 'prompts'} due. Start with ${Math.min(5, due)}.` : 'Nothing due. Practice a topic at your own pace.'}</p>
        </Link>
        <Link href="/labs" className="group py-6 sm:pl-8">
          <h2 className="flex items-center gap-3 font-serif text-2xl group-hover:text-primary"><SquareTerminal size={20} className="text-primary" />Workbench<ArrowUpRight size={17} className="ml-auto text-primary" /></h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{queued ? `${queued} saved ${queued === 1 ? 'lab is' : 'labs are'} ready to continue.` : 'Save a lab from a lesson to work on it at your computer.'}</p>
        </Link>
      </div>
      <section className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl tracking-tight">Course map</h2>
          <Link href="/course" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline">Full roadmap <ArrowRight size={16} /></Link>
        </div>
        <CourseMap modules={modules} />
      </section>
    </div>
  )
}
