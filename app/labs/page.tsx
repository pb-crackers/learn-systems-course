import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getAllModules } from '@/lib/modules'
import { Workbench } from './Workbench'

export const metadata = { title: 'Labs' }

export default function LabsPage() {
  const lessons = getAllModules().flatMap(module => module.lessons)
  const titles = new Map(lessons.map(lesson => [lesson.id, lesson.frontmatter.title]))
  const labs = lessons
    .filter(lesson => !lesson.slug.endsWith('cheat-sheet') || lesson.moduleSlug === '05-cicd')
    .map(({ id, frontmatter }) => {
      // Exercise titles are literal MDX props. Keep the instructions out of the catalog payload.
      const source = readFileSync(join(process.cwd(), 'content/modules', `${id}.mdx`), 'utf8')
      const title = source.match(/<ExerciseCard\s+[^>]*?\btitle="([^"]+)"/)?.[1]
      if (!title) throw new Error(`Missing ExerciseCard title in ${id}`)
      return {
        id,
        title,
        lesson: frontmatter.title,
        module: frontmatter.module,
        prerequisites: frontmatter.prerequisites.flatMap(prerequisite => {
          const name = titles.get(prerequisite)
          return name ? [{ id: prerequisite, name }] : []
        }),
      }
    })
  return <Workbench labs={labs} />
}
