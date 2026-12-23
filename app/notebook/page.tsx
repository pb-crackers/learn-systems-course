import { getAllModules } from '@/lib/modules'
import { Notebook } from './Notebook'

export const metadata = { title: 'Notebook' }

export default function NotebookPage() {
  const lessons = getAllModules().flatMap(module => module.lessons.map(({ id, frontmatter }) => ({
    id, title: frontmatter.title, module: module.title,
  })))
  return <Notebook lessons={lessons} />
}
