import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getModuleBySlug, getAllModules } from '@/lib/modules'
import { LessonIndex } from '@/components/dashboard/CourseMap'
import { Drawing } from '@/components/layout/Drawing'

export const dynamicParams = false
interface Props {
  params: Promise<{ moduleSlug: string }>
}

export default async function ModulePage({ params }: Props) {
  const { moduleSlug } = await params
  const mod = getModuleBySlug(moduleSlug)
  if (!mod) notFound()

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 sm:px-10 sm:py-14">
      <Link href="/course" className="mb-7 inline-flex min-h-11 items-center gap-2 text-sm text-primary hover:underline"><ArrowLeft size={16} />Course map</Link>
      <header className="draft-title">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{mod.title}</h1>
        <Drawing subject="course" />
      </header>
      <p className="mt-4 mb-9 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">{mod.description}</p>
      {mod.lessons.length ? <LessonIndex mod={mod} /> : <p>No lessons have been published in this module.</p>}
    </div>
  )
}

export async function generateStaticParams() {
  return getAllModules().map(mod => ({ moduleSlug: mod.slug }))
}
