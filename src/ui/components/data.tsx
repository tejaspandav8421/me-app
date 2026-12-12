import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Droplet } from 'lucide-react'
import { BrandIcon, type BrandIconName } from './core'

export type Grade = 'A' | 'B' | 'C'

/* ------------------------------------------------------------------ swipe cards + dots */
/** Horizontal snap cards (Today: "today" / "this month"). Dots follow the scroll. */
export function SwipeCards({ children, label, single = false }: { children: ReactNode; label: string; single?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const count = Children.count(children)
  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth
    setIdx(Math.round(el.scrollLeft / (w + (single ? 18 : 12))))
  }
  const go = (i: number) => {
    const el = ref.current
    const child = el?.children[i] as HTMLElement | undefined
    if (el && child) el.scrollTo({ left: child.offsetLeft - el.offsetLeft - 18, behavior: 'smooth' })
  }
  return (
    <>
      <div className={`swipe ${single ? 'single' : ''}`} ref={ref} onScroll={onScroll} role="region" aria-roledescription="carousel" aria-label={label}>{children}</div>
      <div className="dots" role="tablist">
        {Array.from({ length: count }, (_, i) => <i key={i} className={i === idx ? 'on' : ''} role="tab" aria-selected={i === idx} aria-label={`${i + 1}/${count}`} onClick={() => go(i)} style={{ cursor: 'pointer' }} />)}
      </div>
    </>
  )
}

/** Big number card used inside SwipeCards. */
export function HeroCard({ head, value, unit, caption, pair }: { head: ReactNode; value: ReactNode; unit: string; caption: string; pair: ReactNode }) {
  return (
    <div className="hero-card tile">
      {head}
      <div className="big num">{value}<small>{unit}</small></div>
      <div className="mut" style={{ marginTop: -2, color: 'var(--color-charcoal)', opacity: 0.8 }}>{caption}</div>
      {pair}
    </div>
  )
}
type PairItem = { label: string; value: ReactNode; extra?: ReactNode }
/** The white figure strip at the bottom of a HeroCard: two items (`left`, `right`) or up to three (`items`). */
export function Pair({ left, right, items }: { left?: PairItem; right?: PairItem; items?: PairItem[] }) {
  const list = items ?? [left, right].filter(Boolean) as PairItem[]
  return (
    <div className={`pair ${list.length === 3 ? 'three' : ''}`}>
      {list.map((s, i) => <div key={i}><span>{s.label}</span><b className="num">{s.value}{s.extra}</b></div>)}
    </div>
  )
}

/* ------------------------------------------------------------------ grades */
export function GradeBadge({ grade, large }: { grade: Grade; large?: boolean }) {
  return <span className={`grade-badge grade-${grade} ${large ? 'lg' : ''}`} aria-label={`Grade ${grade}`}>{grade}</span>
}
export function GradeChip({ grade, label }: { grade: Grade; label: string }) {
  return <span className={`grade-chip ${grade}`}>{label} <b>{grade}</b></span>
}

/* ------------------------------------------------------------------ date strip */
/** Scrolls a strip so its checked item is visible (right-aligned, like the designs). */
function keepInView(strip: HTMLElement | null) {
  const el = strip?.querySelector<HTMLElement>('[aria-checked="true"]')
  if (!strip || !el) return
  const left = el.offsetLeft - strip.offsetLeft
  if (left < strip.scrollLeft + 40 || left + el.offsetWidth > strip.scrollLeft + strip.clientWidth - 18) strip.scrollTo({ left: left - strip.clientWidth + el.offsetWidth + 18 })
}
export type StripDay = { date: string; weekday: string; day: number; active: boolean }
/** Days of the month; dot = processed, outline = day off. Scrolls the selected day into view. */
export function DateStrip({ days, selected, onSelect, label }: { days: StripDay[]; selected: string; onSelect: (d: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => keepInView(ref.current), [days.length, selected])
  return (
    <div className="date-strip-wrap">
      <div className="date-strip" ref={ref} role="radiogroup" aria-label={label}>
        {days.map((d) => (
          <button key={d.date} type="button" role="radio" aria-checked={d.date === selected} className={`day ${d.active ? '' : 'off'} ${d.date === selected ? 'sel' : ''}`} onClick={() => onSelect(d.date)}>
            <span>{d.weekday}</span><b>{d.day}</b><i />
          </button>
        ))}
      </div>
    </div>
  )
}

/** SFG slots with their grade. */
export function SlotStrip({ slots, selected, onSelect, label }: { slots: { id: string; label: string; grade: Grade }[]; selected: string; onSelect: (id: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => keepInView(ref.current), [slots.length, selected])
  return (
    <div className="date-strip-wrap">
      <div className="date-strip" ref={ref} role="radiogroup" aria-label={label} style={{ gap: 8 }}>
        {slots.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={s.id === selected} className={`slot ${s.id === selected ? 'sel' : ''}`} onClick={() => onSelect(s.id)}>
            <span>{s.label}</span><b className={`grade-${s.grade}`}>{s.grade}</b>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ crop card */
export function CropIcon({ name, size = 38 }: { name: BrandIconName; size?: number }) {
  return <span className="crop-icon" style={{ width: size, height: size, borderRadius: size / 2 }}><BrandIcon name={name} size={Math.round(size * 0.74)} /></span>
}
/** A crop with its main figure on the right and three small figures under a rule. */
export function CropCard({ icon, name, sub, right, tri, children, style, onClick, expanded }: {
  icon: BrandIconName; name: string; sub?: ReactNode; right?: ReactNode
  tri?: { label: string; value: ReactNode; unit?: string }[]; children?: ReactNode; style?: CSSProperties; onClick?: () => void; expanded?: boolean
}) {
  const head = (
    <div className="row between" style={{ gap: 10 }}>
      <div className="row gap10" style={{ minWidth: 0 }}>
        <CropIcon name={icon} />
        <div style={{ minWidth: 0 }}><b style={{ fontSize: 16 }}>{name}</b>{sub && <div className="mut s12">{sub}</div>}</div>
      </div>
      {right}
    </div>
  )
  return (
    <div className="crop-card" style={style}>
      {onClick ? <button type="button" onClick={onClick} aria-expanded={expanded} style={{ display: 'block', width: '100%' }}>{head}</button> : head}
      {tri && (
        <div className="tri">
          {tri.map((x) => <div key={x.label}><span>{x.label}</span><b className="num">{x.value}{x.unit && <> <small>{x.unit}</small></>}</b></div>)}
        </div>
      )}
      {children}
    </div>
  )
}

/** Ten bags; moist ones in amber with a drop. */
export function BagsRow({ total, wet, label }: { total: number; wet: number; label: string }) {
  return (
    <div className="bags" role="img" aria-label={label} style={{ gridTemplateColumns: `repeat(${Math.max(total, 1)}, 1fr)` }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`bag ${i < wet ? 'wet' : ''}`}>
          <BrandIcon name="r2c6" size={27} />
          {i < wet && <em><Droplet /></em>}
        </span>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ crop chips + earnings receipt */
/** Crop filter chips. V3: pass `color` to give a crop its theme (dot of colour when idle, filled when picked). */
export function CropChips<K extends string>({ items, value, onChange, label }: { items: { key: K; label: string; icon?: BrandIconName; color?: string }[]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div className="row gap8 wrap" role="radiogroup" aria-label={label}>
      {items.map((c) => (
        <button key={c.key} type="button" className={`crop-chip ${c.color ? 'themed' : ''}`} role="radio" aria-checked={c.key === value} aria-pressed={c.key === value} onClick={() => onChange(c.key)}
          style={c.color ? { ['--crop' as string]: c.color } : undefined}>
          {c.icon && <BrandIcon name={c.icon} size={22} />}{c.label}
        </button>
      ))}
    </div>
  )
}

export type ReceiptLine = { sign: '+' | '−'; label: string; note?: string; value: ReactNode; rate?: string }
/** + processing + electricity + quality − deduction = earnings. `rate` shows ₹/kg (leave it out for deductions). */
export function EarningsReceipt({ lines, totalLabel, total, totalRate }: { lines: ReceiptLine[]; totalLabel: string; total: ReactNode; totalRate?: string }) {
  return (
    <div className="receipt">
      {lines.map((l) => (
        <div key={l.label} className={`receipt-row ${l.sign === '−' ? 'minus' : ''}`}>
          <span className="sign">{l.sign}</span>
          <span className="what">{l.label}{l.note && <small>{l.note}</small>}</span>
          {l.rate ? <span className="rate">{l.rate}</span> : <span />}
          <b className="num">{l.value}</b>
        </div>
      ))}
      <div className="receipt-row total"><span className="sign">=</span><span className="what">{totalLabel}</span>{totalRate ? <span className="rate">{totalRate}</span> : <span />}<b className="num">{total}</b></div>
    </div>
  )
}
