import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { LessonFrontmatter } from '@/types/content'
import type { QuizQuestion } from '@/types/quiz'
import { LessonNote } from '@/components/content/LessonNote'
import { Drawing } from '@/components/layout/Drawing'
import { ScrollProgressBar } from './ScrollProgressBar'
import { TableOfContents } from './TableOfContents'
import { PrerequisiteBanner } from './PrerequisiteBanner'
import { MarkCompleteButton } from './MarkCompleteButton'
import { DifficultyToggle } from './DifficultyToggle'
import { ExitCheck, QuizSection } from './QuizSection'

interface LessonLayoutProps {
  frontmatter: LessonFrontmatter
  children: React.ReactNode
  quiz?: QuizQuestion[] | null
  prerequisites: { id: string; title: string }[]
  nextLesson?: { id: string; title: string }
}

export function LessonLayout({ frontmatter, children, quiz, prerequisites, nextLesson }: LessonLayoutProps) {
  const lessonId = `${frontmatter.moduleSlug}/${frontmatter.lessonSlug}`
  const moduleHref = `/modules/${frontmatter.moduleSlug}`

  return (
    <div className="lesson-frame mx-auto flex max-w-5xl justify-center gap-12 px-4 pt-7 pb-24 sm:px-8 sm:pt-12">
      <ScrollProgressBar />
      <article className="min-w-0 max-w-[68ch] flex-1 text-[1.125rem] [overflow-wrap:anywhere]">
        <header id="lesson" className="mb-8 scroll-mt-24 border-b border-border pb-7">
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link href="/course" className="hover:underline">Course</Link>
            <span aria-hidden="true">/</span>
            <Link href={moduleHref} className="hover:underline">{frontmatter.module}</Link>
          </nav>
          <div className="draft-title">
            <h1 className="text-balance font-[Georgia,serif] text-4xl leading-[1.1] tracking-tight sm:text-5xl">{frontmatter.title}</h1>
            <Drawing subject="lesson" />
          </div>
          <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">{frontmatter.description}</p>
          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
            <span className="font-mono text-muted-foreground">Lesson {frontmatter.order} · {frontmatter.difficulty}</span>
            {frontmatter.difficulty === 'Challenge' && <DifficultyToggle />}
          </div>
        </header>
        <PrerequisiteBanner prerequisites={prerequisites} />
        <QuizSection key={lessonId} lessonId={lessonId} questions={quiz ?? []}>
          <div className="prose max-w-none text-[1.0625rem] leading-[1.75] text-foreground sm:text-lg dark:prose-invert prose-headings:scroll-mt-24 prose-headings:text-foreground prose-a:text-primary prose-strong:text-foreground prose-code:text-foreground prose-code:before:content-none prose-code:after:content-none [&_pre]:my-0 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto [&_table]:[overflow-wrap:normal] [&_table]:text-sm [&_table_td]:min-w-32 [&_figure]:overflow-x-auto">
            {children}
          </div>
          <MarkCompleteButton lessonId={lessonId} />
          {!!quiz?.length && <ExitCheck />}
        </QuizSection>
        <footer className="mt-9 flex flex-wrap items-center justify-between gap-x-6 border-t border-border py-5 text-base">
          <Link href="/practice" className="py-3 text-muted-foreground hover:underline">Practice</Link>
          <Link href={nextLesson ? `/modules/${nextLesson.id}` : moduleHref} className="inline-flex items-center gap-2 py-3 font-medium text-primary hover:underline">
            {nextLesson ? `Next: ${nextLesson.title}` : 'Back to module'} <ArrowRight className="shrink-0" size={18} aria-hidden />
          </Link>
        </footer>
      </article>
      <LessonNote key={lessonId} lessonId={lessonId} title={frontmatter.title} />
      <aside className="hidden w-52 shrink-0 xl:block">
        <TableOfContents key={lessonId} lessonId={lessonId} />
      </aside>
    </div>
  )
}
