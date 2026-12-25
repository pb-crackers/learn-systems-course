import { notFound } from 'next/navigation'
import { getLessonContent } from '@/lib/mdx'
import { getAllModules } from '@/lib/modules'
import { LessonLayout } from '@/components/lesson/LessonLayout'

export const dynamicParams = false
const lessons = getAllModules().flatMap(module => module.lessons)
const titles = new Map(lessons.map(lesson => [lesson.id, lesson.frontmatter.title]))
interface Props {
  params: Promise<{ moduleSlug: string; lessonSlug: string }>
}

export default async function LessonPage({ params }: Props) {
  const { moduleSlug, lessonSlug } = await params
  const lesson = await getLessonContent(moduleSlug, lessonSlug)
  if (!lesson) notFound()

  const { default: MDXContent, frontmatter, quiz } = lesson

  const currentIdx = lessons.findIndex(l => l.id === `${moduleSlug}/${lessonSlug}`)
  const next = lessons[currentIdx + 1]
  const prerequisites = frontmatter.prerequisites.map(id => ({ id, title: titles.get(id)! }))

  return (
    <LessonLayout frontmatter={frontmatter} quiz={quiz} prerequisites={prerequisites}
      nextLesson={next && { id: next.id, title: next.frontmatter.title }}>
      <MDXContent />
    </LessonLayout>
  )
}

export async function generateStaticParams() {
  return lessons.map(({ moduleSlug, slug }) => ({ moduleSlug, lessonSlug: slug }))
}
