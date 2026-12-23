import { Practice } from '@/components/practice/Practice'
import { getBank } from '@/lib/bank'

export const metadata = { title: 'Daily practice' }

export default async function PracticePage() {
  return <Practice bank={await getBank()} />
}
