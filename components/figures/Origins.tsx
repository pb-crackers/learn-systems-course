'use client'

import { useState, type ReactNode } from 'react'

const control = 'min-h-11 rounded border border-border px-2 text-sm font-medium hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:underline aria-pressed:underline-offset-4'
const value = 'font-mono font-semibold text-amber-900 dark:text-orange-300'

function Plate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="not-prose my-8 border-y border-border py-5 text-base leading-relaxed">
      <figcaption className="mb-5 font-mono text-sm text-muted-foreground">{title}</figcaption>
      {children}
    </figure>
  )
}

const trace = [
  ['Source', 'const total: number = n + 1', 'The annotation tells a TypeScript checker what you expect. Suppose n holds the number 6.'],
  ['JavaScript', 'const total = n + 1', 'For this line, stripping types leaves an ordinary JavaScript addition. No CPU instruction has been chosen.'],
  ['Tree', 'Add(Name(n), Number(1))', 'Our toy parser groups the right side into one operation with two children. It has not looked up n yet.'],
  ['Evaluator', 'Add(6, 1) → 7', 'The evaluator looks up n, visits the literal, then adds. Our teaching language only adds numbers.'],
  ['Processor', 'load → compute → store', 'A possible machine-level sketch. The CPU runs native instructions for the evaluator itself. An optimizer might instead keep 7 in a register or remove unused work.'],
]

export function ExecutionTrace() {
  const [step, setStep] = useState(0)
  return (
    <Plate title="Fig. 1 · A name becomes a value">
      <div className="grid gap-1" role="group" aria-label="Inspect a layer of execution">
        {trace.map(([name, code], i) => (
          <button key={name} type="button" aria-pressed={i === step} onClick={() => setStep(i)}
            className="grid min-h-12 cursor-pointer gap-x-4 border-l-2 border-border px-3 py-2 text-left hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary/10 sm:grid-cols-[8rem_1fr]">
            <span className="text-sm text-primary">{step === i ? '→ ' : `${i + 1}. `}{name}</span>
            <span className={i === step ? value : 'font-mono'}>{code}</span>
          </button>
        ))}
      </div>
      <p className="mt-4" aria-live="polite">{trace[step][2]}</p>
    </Plate>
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
    <Plate title="Fig. 2 · One source, two possible trees">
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
    <Plate title="Fig. 3 · Who answers the read?">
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
