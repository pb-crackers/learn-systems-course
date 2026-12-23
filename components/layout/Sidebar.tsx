import { getAllModules } from '@/lib/modules'
import { SidebarClient } from './SidebarClient'

export function Sidebar() {
  const modules = getAllModules()
    .filter(mod => mod.lessons.length)
    .map(({ slug, order, title }) => ({ slug, order, title }))
  return <SidebarClient modules={modules} />
}
