import { CourseMap } from '@/components/dashboard/CourseMap'
import { Drawing } from '@/components/layout/Drawing'
import { getAllModules } from '@/lib/modules'

export const metadata = { title: 'Course map' }

const milestones = [
  ['Interpreter', 'Extend the expression evaluator with scope, closures and diagnostics.'],
  ['Bytecode machine', 'Trace stack frames, allocation, garbage collection and CPU instructions.'],
  ['Types and effects', 'Track ownership, resource lifetimes and capabilities.'],
  ['Compiler', 'Lower code to an intermediate representation, optimize it and link a program.'],
  ['Operating systems', 'Follow system calls, virtual memory, threads and cancellation.'],
  ['Networks and storage', 'Connect sockets to durable logs, transactions and crash recovery.'],
  ['Distributed work', 'Test retries, leases and replication by injecting faults.'],
  ['Verification', 'Check invariants with generated tests and a small proof checker.'],
  ['Agent infrastructure', 'Isolate tools and replay traces of a controlled browser task.'],
  ['Original project', 'Build a language and runtime for agent workflows. Compare crash recovery against a baseline.'],
]

export default function CoursePage() {
  const modules = getAllModules()
  const total = modules.reduce((count, mod) => count + mod.lessons.length, 0)
  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-10 sm:py-16">
      <header className="draft-title">
        <h1 className="font-serif text-4xl tracking-tight sm:text-6xl">Course map</h1>
        <Drawing subject="course" />
      </header>
      <p className="mt-5 mb-9 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
        Start with a saved file, follow it to the CPU, then build a language of your own. All {total} published lessons are open in any order.
      </p>
      <CourseMap modules={modules} />
      <section className="mt-14">
        <h2 className="font-serif text-3xl">Language project roadmap</h2>
        <p className="mt-3 max-w-[62ch] leading-relaxed text-muted-foreground">These are planned milestones, separate from the published lessons. Each adds a feature and examines its cost on a real system.</p>
        <ol className="mt-6 list-decimal space-y-4 pl-6 marker:font-mono marker:text-sm marker:text-muted-foreground">
          {milestones.map(([title, description]) => <li key={title} className="pl-2 leading-relaxed"><strong className="font-semibold">{title}.</strong> {description}</li>)}
        </ol>
      </section>
    </div>
  )
}
