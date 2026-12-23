import { getBank } from '@/lib/bank'
export const dynamic = 'force-static'
export async function GET() {
  return Response.json(await getBank())
}
