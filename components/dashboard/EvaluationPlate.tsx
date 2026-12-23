'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Source order and traversal order differ. The same index ties a token to its node and step.
const tokens = [
  { symbol: '2', x: 66, y: 126, step: 1, value: 2, text: 'Read 2. Keep it for the addition.' },
  { symbol: '+', x: 148, y: 48, step: 5, value: 14, text: 'Add 2 + 12. The whole expression gives 14.' },
  { symbol: '3', x: 158, y: 207, step: 2, value: 3, text: 'Read 3, the left side of the multiplication.' },
  { symbol: '*', x: 225, y: 126, step: 4, value: 12, text: 'Multiply 3 × 4 before adding 2.' },
  { symbol: '4', x: 286, y: 207, step: 3, value: 4, text: 'Read 4. Both factors are now available.' },
]
const traversal = [tokens[0], tokens[2], tokens[4], tokens[3], tokens[1]]
const traces = [
  'M66 126H128L149 105H307',
  'M158 207V165H267L292 140V105H307',
  'M286 207V105H307',
  'M225 126H267L288 105H307',
  'M148 48H266L288 70V105H307',
]
const pins = Array.from({ length: 8 }, (_, i) => i * 9 - 31.5)

export function EvaluationPlate() {
  const [step, setStep] = useState(4)
  const active = traversal[step - 1]

  return (
    <figure className="mx-auto w-full max-w-lg border-y border-primary/40 text-primary">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-1 py-3 font-mono text-xs">
        <span>Fig. 01 · Expression tree</span>
        <span className="text-muted-foreground">Select a token</span>
      </figcaption>
      <div role="group" aria-label="Source tokens" className="flex justify-center gap-1.5 pb-2">
        {tokens.map(token => (
          <button key={token.symbol} type="button" aria-pressed={active === token} aria-label={`Trace ${token.symbol}`} onClick={() => setStep(token.step)} className="grid size-11 place-items-center rounded border border-primary/35 bg-card font-mono text-xl hover:border-primary aria-pressed:border-copper aria-pressed:bg-copper/10 aria-pressed:font-bold aria-pressed:text-copper aria-pressed:underline sm:size-12">
            {token.symbol}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 416 254" className="w-full" aria-hidden="true" fill="none" stroke="currentColor">
        <defs>
          <pattern id="graph" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M0 16V0H16" opacity=".11" />
            <circle cx="0" cy="0" r="1.7" fill="currentColor" opacity=".22" stroke="none" />
          </pattern>
          <pattern id="etch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <path d="M0 0V4" strokeWidth="1.25" opacity=".7" />
          </pattern>
        </defs>
        <rect x="0" y="8" width="416" height="240" fill="url(#graph)" />
        <path d="M0 14h12M6 8v12m398-6h12m-6-6v12M0 242h12m-6-6v12m398-6h12m-6-6v12" />
        <path d="M66 126 148 48 225 126 158 207M225 126l61 81" strokeWidth="2" />
        <g strokeDasharray="3 3" opacity=".65">
          <path d="M38 126H24v80h78M148 20V10m138 225v10" />
        </g>
        <g fontSize="12" stroke="none" fill="currentColor" className="font-mono">
          <text x="32" y="199">literal</text>
          <text x="29" y="40">operator</text>
          <text x="351" y="186" textAnchor="middle">value</text>
        </g>
        <path d="M28 47h78l9 4M101 202l8 4-8 4" />
        <g transform="translate(351 110)">
          {[0, 90, 180, 270].map(angle => (
            <g key={angle} transform={`rotate(${angle})`}>
              {pins.map(x => <rect key={x} x={x - 2} y="-54" width="4" height="11" rx="1" fill="var(--background)" />)}
            </g>
          ))}
          <rect x="-44" y="-44" width="88" height="88" rx="5" strokeWidth="1.6" fill="url(#etch)" />
          <rect x="-37" y="-37" width="74" height="74" rx="3" fill="var(--background)" />
          <circle cx="-30" cy="-30" r="2" fill="currentColor" />
          <path d="M-26-21h52m-52 43h52" opacity=".5" />
          <text textAnchor="middle" y="11" stroke="none" fill="var(--copper)" className="font-mono text-[32px]">{active.value}</text>
        </g>
        <path d={traces[step - 1]} stroke="var(--copper)" strokeWidth="1.6" strokeDasharray="5 4" />
        {tokens.map(token => {
          const selected = active === token
          return (
            <g key={token.symbol} transform={`translate(${token.x} ${token.y})`} className={selected ? 'text-copper' : undefined}>
              <circle cx="2.5" cy="4" r="24" fill="url(#etch)" />
              <circle r="24" fill="var(--background)" strokeWidth={selected ? 2.5 : 1.5} />
              {selected && <circle r="31" strokeWidth="1.5" />}
              <text textAnchor="middle" y="8" fill="currentColor" stroke="none" className="font-mono text-2xl">{token.symbol}</text>
            </g>
          )
        })}
      </svg>
      <div className="flex items-center gap-2 border-t border-primary/20 py-2">
        <button type="button" aria-label="Previous evaluation step" onClick={() => setStep(step === 1 ? tokens.length : step - 1)} className="grid size-11 shrink-0 place-items-center rounded hover:bg-accent"><ChevronLeft size={20} /></button>
        <p className="flex-1 text-center text-sm leading-snug text-foreground" aria-live="polite" aria-atomic="true">
          <span className="mb-1 block font-mono text-xs text-copper">Step {step} / {tokens.length}</span>
          {active.text}
        </p>
        <button type="button" aria-label="Next evaluation step" onClick={() => setStep(step === tokens.length ? 1 : step + 1)} className="grid size-11 shrink-0 place-items-center rounded hover:bg-accent"><ChevronRight size={20} /></button>
      </div>
      <details className="text-sm">
        <summary className="w-fit py-3 hover:underline">Read the full trace</summary>
        <p className="text-foreground">The addition has two children: 2 and the product of 3 and 4. This evaluator visits the left child first.</p>
        <ol className="mb-4 list-decimal space-y-1 pt-2 pl-5 text-foreground">
          {traversal.map(token => <li key={token.symbol}>{token.text}</li>)}
        </ol>
      </details>
    </figure>
  )
}
