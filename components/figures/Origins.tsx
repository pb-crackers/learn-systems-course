'use client'

import { useState, type ReactNode } from 'react'

const control = 'min-h-11 rounded border border-border px-2 text-sm font-medium hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:underline aria-pressed:underline-offset-4'
const value = 'font-mono font-semibold text-amber-900 dark:text-orange-300'

function Plate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="not-prose my-8 rounded-xl border border-border p-4 text-base leading-relaxed sm:p-5">
      <figcaption className="mb-4 font-semibold">{title}</figcaption>
      {children}
    </figure>
  )
}

export function SourceBytes() {
  const [digit, setDigit] = useState(1)
  const [last, setLast] = useState<number | null>(null)
  const source = `6 + ${digit}`
  return (
    <figure className="paper not-prose my-6 w-full min-w-0 p-4 text-base leading-relaxed sm:p-6">
      <figcaption className="font-semibold">Save a change, then run it</figcaption>
      <p className="mt-2 text-sm text-muted-foreground">Each character in this file takes one byte. The bottom row shows its decimal value.</p>
      <div className="my-5 grid grid-cols-5 gap-1 rounded-lg border bg-accent/40 p-2 text-center font-mono" aria-label="Characters and their UTF-8 bytes">
        {Array.from(source, (char, i) => (
          <div key={i} className={`rounded border bg-card py-2 ${i === 4 ? 'border-copper text-copper' : 'text-primary'}`}>
            <div className="text-xl">{char === ' ' ? <span className="text-xs font-sans">space</span> : char}</div>
            <div className="mt-1 text-sm">{char.charCodeAt(0)}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={control} onClick={() => setDigit(digit === 1 ? 2 : 1)}>Save 6 + {digit === 1 ? 2 : 1}</button>
        <button type="button" className="ink-button" onClick={() => setLast(digit)}>Run saved file</button>
      </div>
      <div aria-live="polite" className="mt-4 border-t pt-3">
        <p>Saved text: <code className={value}>{source}</code></p>
        <p>Last run: {last === null ? 'No result yet' : <code className={value}>6 + {last} = {6 + last}</code>}</p>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">A simulation. No file is written to your device.</p>
    </figure>
  )
}

const tokens = ['2', '+', '3', '*', '4']
const timesFirst = { order: [0, 2, 4, 3, 1], points: [[76, 100], [144, 34], [154, 166], [212, 100], [270, 166]] }
const plusFirst = { order: [0, 2, 1, 4, 3], points: [[18, 166], [76, 100], [134, 166], [144, 34], [212, 100]] }

export function ExpressionTree() {
  const [addition, setAddition] = useState(false)
  const [selected, setSelected] = useState(0)
  const { order, points } = addition ? plusFirst : timesFirst
  const steps = ['Read 2', addition ? '2 + 3 = 5' : '2 + 12 = 14', 'Read 3', addition ? '5 × 4 = 20' : '3 × 4 = 12', 'Read 4']
  const position = order.indexOf(selected)
  return (
    <Plate title="Which operation needs the other answer?">
      <p className="mb-4 text-sm">Select a symbol, then change the rule. The ring follows that symbol. Each line connects an operation to one of its inputs.</p>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Which operator binds more tightly?">
        <button className={control} type="button" aria-pressed={!addition} onClick={() => setAddition(false)}>Multiply first</button>
        <button className={control} type="button" aria-pressed={addition} onClick={() => setAddition(true)}>Add first</button>
      </div>
      <div className="mx-auto mt-5 grid max-w-72 grid-cols-5 gap-1" role="group" aria-label="Select a source token">
        {tokens.map((token, i) => <button type="button" key={token} className={`${control} font-mono text-lg`} aria-pressed={selected === i} onClick={() => setSelected(i)}>{token}</button>)}
      </div>
      <svg viewBox="-8 0 304 196" className="mx-auto w-full max-w-96" role="img" aria-label={addition ? 'Multiply the sum of 2 and 3 by 4.' : 'Add 2 to the product of 3 and 4.'}>
        <path d={addition ? 'M18 166L76 100L134 166M76 100L144 34L212 100' : 'M76 100L144 34L212 100M154 166L212 100L270 166'} fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5" />
        {points.map(([x, y], i) => (
          <g transform={`translate(${x} ${y})`} key={tokens[i]}>
            {selected === i && <circle r="24" fill="none" stroke="currentColor" className="text-primary" strokeWidth="2" />}
            <circle r="19" stroke="currentColor" className={selected === i ? 'fill-primary text-primary' : 'fill-background text-muted-foreground'} />
            <text y="6" textAnchor="middle" className={`font-mono text-lg ${selected === i ? 'fill-primary-foreground' : 'fill-foreground'}`}>{tokens[i]}</text>
          </g>
        ))}
      </svg>
      <div className="text-center" aria-live="polite" aria-atomic="true">
        Step {position + 1} of 5 · <span className={value}>{steps[selected]}</span>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button type="button" className={control} onClick={() => setSelected(order[position === 0 ? 4 : position - 1])}>{position === 0 ? 'Last step' : 'Previous'}</button>
        <button type="button" className={control} onClick={() => setSelected(order[(position + 1) % order.length])}>{position === 4 ? 'Start over' : 'Next step'}</button>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer py-2 text-primary">Read the whole trace</summary>
        <ol className="list-decimal pl-6">{order.map(i => <li key={i}>{steps[i]}</li>)}</ol>
      </details>
    </Plate>
  )
}

const providers = [
  ['Memory', 'Map lookup', '"50\\n"', 'Trim, parse, add 2 → 52'],
  ['File allowed', 'OS opens file', '"20\\n"', 'Trim, parse, add 2 → 22'],
  ['File denied', 'OS refuses open', 'Permission error', 'The error propagates. No addition.'],
]

export function ReaderBoundary() {
  const [index, setIndex] = useState(0)
  const [, operation, response, result] = providers[index]
  return (
    <Plate title="Who answers the read?">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a simulated reader and access policy">
        {providers.map(([name], i) => <button type="button" key={name} className={control} aria-pressed={i === index} onClick={() => setIndex(i)}>{name}</button>)}
      </div>
      <div className="mt-5 space-y-3 border-l border-border pl-4" aria-live="polite" aria-atomic="true">
        <div>Expression <span className="font-mono">size + 2</span></div>
        <div className="font-mono">↓ read(&quot;page_size.txt&quot;)</div>
        <div className="border-y border-dashed border-muted-foreground py-3">{operation} → <span className={value}>{response}</span></div>
        <div>↑ {result}</div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">A model of our TypeScript lab. No files are opened here.</p>
    </Plate>
  )
}
