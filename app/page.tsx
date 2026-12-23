import { getAllModules } from '@/lib/modules'
import { CourseDashboard } from '@/components/dashboard/CourseDashboard'

export default function HomePage() {
  return <CourseDashboard modules={getAllModules()} />
}
