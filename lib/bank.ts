import { getLessonContent } from './mdx'
import { getAllModules } from './modules'
import type { Question } from '@/types/study'

export async function getBank(): Promise<Question[]> {
  const lessons = getAllModules().flatMap((m) => m.lessons)
  const groups = await Promise.all(
    lessons.map(async (lesson) => {
      const content = await getLessonContent(lesson.moduleSlug, lesson.slug)
      if (!content?.quiz?.length || content.frontmatter.lessonSlug !== lesson.slug)
        throw Error(`Missing quiz: ${lesson.id}`)
      if (
        lesson.moduleSlug === '00-origins' &&
        content.quiz.filter((q) => q.id.endsWith('-delayed')).length !== 1
      ) {
        throw Error(`Expected one delayed variant: ${lesson.id}`)
      }
      const ids = new Set<string>()
      return content.quiz.map((question) => {
        if (
          !question.id ||
          ids.has(question.id) ||
          question.options.length !== 4 ||
          !question.options[question.correctIndex] ||
          !question.explanation
        ) {
          throw Error(`Invalid question: ${lesson.id} / ${question.id}`)
        }
        ids.add(question.id)
        return { ...question, lessonId: lesson.id, title: lesson.frontmatter.title }
      })
    }),
  )
  return groups.flat()
}
