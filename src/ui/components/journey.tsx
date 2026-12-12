import type { ReactNode } from 'react'
import { Check, Hourglass } from 'lucide-react'
import { BrandIcon, Steps12, type BrandIconName } from './core'

/** Ownership dryer: one square per EMI, paid squares in the brand gradient. */
export function OwnershipDryer({ paid, total = 36, width = 146 }: { paid: number; total?: number; width?: number }) {
  const cells: ReactNode[] = []
  let k = 0
  const cols = 6
  const rows = Math.ceil(total / cols)
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = 0; c < cols; c++) {
      const done = k < paid
      cells.push(<rect key={k} x={20 + c * 19.2} y={87 + r * (81.6 / rows)} width={16} height={(81.6 / rows) - 3.1} rx={2.5} fill={done ? 'url(#own)' : '#fff'} stroke={done ? 'none' : '#D6E4D3'} strokeWidth={1.5} />)
      k++
    }
  }
  return (
    <svg width={width} height={(width * 180) / 150} viewBox="0 0 150 180" role="img" aria-label={`${paid} of ${total} EMIs paid`} style={{ flex: 'none' }}>
      <defs><linearGradient id="own" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#6AA64A" /><stop offset="1" stopColor="#9DCB3B" /></linearGradient></defs>
      <polygon points="14,34 132,14 140,46 22,66" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="3.2" strokeLinejoin="round" />
      <g stroke="#6AA64A" strokeWidth="2"><line x1="43" y1="29" x2="51" y2="61" /><line x1="73" y1="24" x2="81" y2="56" /><line x1="103" y1="19" x2="111" y2="51" /><line x1="18" y1="50" x2="136" y2="30" /></g>
      <line x1="30" y1="65" x2="34" y2="78" stroke="#6AA64A" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="124" y1="44" x2="118" y2="78" stroke="#6AA64A" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="10" y="78" width="130" height="94" rx="12" fill="#fff" stroke="#6AA64A" strokeWidth="3.2" />
      {cells}
      <line x1="26" y1="172" x2="26" y2="180" stroke="#6AA64A" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="124" y1="172" x2="124" y2="180" stroke="#6AA64A" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}

export type DryerPart = 'panel' | 'fan' | 'trays' | 'door' | 'wiring'

/** Line drawing of the solar conduction dryer with tappable parts (Help screen). */
export function DryerDiagram({ selected, onPick }: { selected?: string | string[]; onPick: (p: DryerPart) => void }) {
  const on = (p: DryerPart) => (Array.isArray(selected) ? selected.includes(p) : selected === p)
  const hit = (p: DryerPart) => ({ onClick: () => onPick(p), style: { cursor: 'pointer' } as const })
  return (
    <svg width="100%" viewBox="0 0 360 330" aria-hidden="true" style={{ display: 'block' }}>
      <ellipse cx="180" cy="306" rx="128" ry="9" fill="#D6E4D3" />
      <g {...hit('panel')}>
        <polygon points="70,78 270,44 284,104 84,138" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="3.5" strokeLinejoin="round" />
        <g stroke="#6AA64A" strokeWidth="2.2"><line x1="120" y1="70" x2="134" y2="130" /><line x1="170" y1="61" x2="184" y2="121" /><line x1="220" y1="53" x2="234" y2="113" /><line x1="77" y1="108" x2="277" y2="74" /></g>
      </g>
      <line x1="94" y1="137" x2="100" y2="160" stroke="#6AA64A" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="266" y1="104" x2="260" y2="160" stroke="#6AA64A" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="76" y="160" width="200" height="124" rx="14" fill="#fff" stroke="#6AA64A" strokeWidth="3.5" />
      <g {...hit('door')}><rect x="92" y="174" width="122" height="96" rx="8" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="2.6" /><rect x="204" y="206" width="6" height="24" rx="3" fill="#6AA64A" /></g>
      <g {...hit('trays')}>
        <g stroke="#6AA64A" strokeWidth="2.6" strokeLinecap="round"><line x1="102" y1="196" x2="194" y2="196" /><line x1="102" y1="218" x2="194" y2="218" /><line x1="102" y1="240" x2="194" y2="240" /></g>
        <g fill="#9DCB3B"><circle cx="116" cy="189" r="4" /><circle cx="132" cy="189" r="4" /><circle cx="148" cy="189" r="4" /><circle cx="120" cy="211" r="4" /><circle cx="136" cy="211" r="4" /></g>
      </g>
      <g {...hit('fan')}>
        <circle cx="246" cy="222" r="22" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="3" />
        <g fill="#6AA64A"><ellipse cx="246" cy="210" rx="5" ry="11" /><ellipse cx="246" cy="210" rx="5" ry="11" transform="rotate(120 246 222)" /><ellipse cx="246" cy="210" rx="5" ry="11" transform="rotate(240 246 222)" /></g>
        <circle cx="246" cy="222" r="4" fill="#fff" stroke="#6AA64A" strokeWidth="2" />
      </g>
      <g {...hit('wiring')}>
        <rect x="36" y="186" width="30" height="40" rx="5" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="3" /><rect x="46" y="196" width="10" height="16" rx="2" fill="#6AA64A" />
        <path d="M51 186 q-6 -40 36 -52" fill="none" stroke="#6AA64A" strokeWidth="3" strokeLinecap="round" />
      </g>
      <line x1="98" y1="284" x2="98" y2="300" stroke="#6AA64A" strokeWidth="5" strokeLinecap="round" />
      <line x1="254" y1="284" x2="254" y2="300" stroke="#6AA64A" strokeWidth="5" strokeLinecap="round" />
      {on('fan') && <circle cx="246" cy="222" r="34" fill="none" stroke="#464548" strokeWidth="3" strokeDasharray="5 5" />}
      {on('panel') && <polygon points="62,70 276,34 292,110 78,146" fill="none" stroke="#464548" strokeWidth="3" strokeDasharray="5 5" />}
      {on('door') && <rect x="86" y="168" width="134" height="108" rx="12" fill="none" stroke="#464548" strokeWidth="3" strokeDasharray="5 5" />}
      {on('trays') && <rect x="96" y="180" width="104" height="68" rx="10" fill="none" stroke="#464548" strokeWidth="3" strokeDasharray="5 5" />}
      {on('wiring') && <rect x="28" y="128" width="64" height="106" rx="12" fill="none" stroke="#464548" strokeWidth="3" strokeDasharray="5 5" />}
    </svg>
  )
}

/** Stepping stones (PMFME subsidy): done ✓, now ⌛, numbers to come. Tap a stone to read it. */
export function Stones({ labels, current, open, onOpen }: { labels: string[]; current: number; open: number; onOpen: (i: number) => void }) {
  const n = labels.length
  return (
    <div className="stones" style={{ ['--done' as string]: `${(current / Math.max(1, n - 1)) * 100}%` }}>
      {labels.map((l, i) => {
        const cls = i < current ? 'done' : i === current ? 'now' : ''
        return (
          <button key={i} type="button" className={`stone ${cls}`} onClick={() => onOpen(i)} aria-expanded={open === i}>
            <span>{cls === 'done' ? <Check size={20} strokeWidth={3} /> : cls === 'now' ? <Hourglass size={20} /> : i + 1}</span>
            <small>{l}</small>
          </button>
        )
      })}
    </div>
  )
}

export type JourneyStep = { icon: BrandIconName | ReactNode; title: string; date?: string; note?: string; status: 'done' | 'now' | 'todo'; steps12?: number; nowText?: string }
/** Stage journey: her application (माझा अर्ज) and the LG group tracker. */
export function StageJourney({ steps, small }: { steps: JourneyStep[]; small?: boolean }) {
  return (
    <div>
      {steps.map((s, i) => (
        <div key={i} className={`sj ${s.status === 'todo' ? '' : s.status}`}>
          <span className={`sj-dot ${small ? 'sm' : ''}`}>{typeof s.icon === 'string' ? <BrandIcon name={s.icon as BrandIconName} size={26} /> : s.icon}</span>
          <div className="sj-body">
            <div className="row between" style={{ gap: 8 }}><b>{s.title}</b>{s.date && <span className="mut s12">{s.date}</span>}</div>
            {s.note && <span className="mut s12" style={{ display: 'block' }}>{s.note}</span>}
            {s.status === 'now' && s.steps12 != null && <Steps12 done={s.steps12} />}
            {s.status === 'now' && s.nowText && <div className="s12 m" style={{ marginTop: 6 }}>{s.nowText}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Delivery-style repair tracker. */
export function RepairJourney({ steps, stage }: { steps: { title: string; sub: string; icon: ReactNode }[]; stage: number }) {
  return (
    <div className="card journey" style={{ borderRadius: 26, padding: 16 }}>
      {steps.map((s, i) => {
        const n = i + 1
        const cls = stage >= steps.length || n < stage ? 'done' : n === stage ? 'now' : ''
        return (
          <div key={i} className={`j ${cls}`}>
            <span>{cls === 'done' ? <Check size={20} strokeWidth={3} /> : s.icon}</span>
            <b>{s.title}</b>
            <small>{s.sub}</small>
          </div>
        )
      })}
    </div>
  )
}
