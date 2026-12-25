const diamond = 'M40 53 119 13 199 53 120 93Z'

export function Drawing({ subject }: { subject: 'notes' | 'labs' | 'course' | 'review' | 'lesson' }) {
  return (
    <svg viewBox="0 0 240 148" className="drawing" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round">
      <g opacity=".46" strokeWidth=".85">
        <path d="M9 36 222 142M10 110 220 4M40 12v120M199 12v120M119 1v141" strokeDasharray="4 4" />
        <path d="M18 53v39m-5-34 10-10m-10 49 10-10M9 53h24M9 92h24M210 53h19m-9-9v18" />
      </g>
      {[38, 19, 0].map(dy => (
        <g key={dy} transform={`translate(0 ${dy})`}>
          <path d="M40 53v6l80 40 79-40v-6l-79 40Z" fill="var(--accent)" />
          <path d={diamond} fill="var(--card)" />
          <path d={diamond} fill="currentColor" opacity={dy / 175} />
          <path d="M120 93v6M46 56v6m5-3.5v6m5-3.5v6" />
        </g>
      ))}
      <g transform="matrix(1 -.5 1 .5 40 53)">
        {subject === 'notes' ? <>
          <path d="M14 1v78M22 17h47M22 28h37M22 39h45M22 50h21M22 61h33" />
          <path d="M5 8h5m-5 12h5M5 32h5M5 44h5M5 56h5M5 68h5" strokeWidth="3" />
          <path d="M35 69l9-4h60v8H44Z" stroke="var(--copper)" fill="var(--card)" /><path d="M44 69h51m0-4v8m-51-8v8" stroke="var(--copper)" />
        </> : subject === 'course' || subject === 'lesson' ? <>
          <path d="M40 18v17H16v24m24-24v24m0-24h24v24" />
          {[16,40,64].map(x => <circle key={x} cx={x} cy="59" r="6" fill="var(--card)" />)}
          <circle cx="40" cy="17" r="9" stroke="var(--copper)" /><circle cx="40" cy="17" r="4" fill="var(--copper)" stroke="none" />
        </> : subject === 'review' ? <>
          <path d="M19 31a23 23 0 1 1 0 18M13 19l6 12 12-5" /><path stroke="var(--copper)" strokeWidth="4" d="m30 40 7 7 15-15" />
        </> : <>
          <rect x="19" y="19" width="42" height="42" /><rect x="27" y="27" width="26" height="26" fill="var(--accent)" stroke="var(--copper)" />
          {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 40 40)`} d="M25 19V8m6 11V8m6 11V8m6 11V8m6 11V8m6 11V8" />)}
        </>}
      </g>
    </svg>
  )
}
