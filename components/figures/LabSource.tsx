import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function LabSource({ part }: { part: 1 | 2 | 3 | 4 }) {
  const source = readFileSync(join(process.cwd(), 'labs/origins.mts'), 'utf8')
  const end = part === 4 ? source.length : source.indexOf(`// Part ${part + 1}:`)
  const cumulative = source.slice(0, end).trimEnd() + '\n'
  return (
    <details className="not-prose my-4 min-w-0 border-y border-border py-2">
      <summary className="cursor-pointer py-3 text-base font-medium text-primary">
        Compare your code · Part {part}
      </summary>
      <a className="inline-block py-2 text-sm text-primary underline underline-offset-4"
        download="origins.mts" href={`data:text/plain;charset=utf-8,${encodeURIComponent(cumulative)}`}>
        Download the complete file through part {part}
      </a>
      <pre className="max-h-96 overflow-auto py-3 font-mono text-sm" tabIndex={0}>
        <code>{cumulative.slice(cumulative.indexOf(`// Part ${part}:`))}</code>
      </pre>
    </details>
  )
}
