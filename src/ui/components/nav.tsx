import type { ComponentType, ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { usePrefs, bi, type Bi } from '../lib/i18n'
import { BrandIcon } from './core'

export type DockItem = { to: string; label: Bi; Icon: ComponentType<{ size?: number; strokeWidth?: number }>; badge?: boolean }

/**
 * The dock: Today sits in the centre on the brand gradient (the S4S sun), four jobs around it.
 * Pass exactly four items. `todayTo` is the centre route.
 */
export function Dock({ items, todayTo = '/', todayLabel = bi('आज', 'Today') }: { items: [DockItem, DockItem, DockItem, DockItem]; todayTo?: string; todayLabel?: Bi }) {
  const { t } = usePrefs()
  const { pathname } = useLocation()
  const isToday = pathname === todayTo
  const on = (to: string) => pathname === to || pathname.startsWith(to + '/')
  const Item = ({ i }: { i: DockItem }) => (
    <Link to={i.to} className={`dock-it ${on(i.to) ? 'on' : ''}`} aria-current={on(i.to) ? 'page' : undefined}>
      <span style={{ position: 'relative' }}><i.Icon size={23} strokeWidth={on(i.to) ? 2.5 : 2} />{i.badge && <em className="bell-dot" style={{ top: 2, right: 10 }} />}</span>
      {t(i.label)}
    </Link>
  )
  return (
    <nav className="dock" aria-label={t(bi('मुख्य मेनू', 'Main menu'))}>
      <div className="dock-bar">
        <Item i={items[0]} /><Item i={items[1]} /><div /><Item i={items[2]} /><Item i={items[3]} />
      </div>
      <Link to={todayTo} className={`dock-sun ${isToday ? '' : 'off'}`} aria-current={isToday ? 'page' : undefined}>
        <span><BrandIcon name="r3c8" size={40} /></span>
        {t(todayLabel)}
      </Link>
    </nav>
  )
}

/** Segmented switch that straddles the title band (Work tabs). Items are links or buttons. */
export function Segmented<K extends string>({ items, value, onChange, compact, label }: {
  items: { key: K; label: ReactNode; to?: string }[]; value: K; onChange?: (k: K) => void; compact?: boolean; label: string
}) {
  return (
    <div className="pad seg-wrap">
      <div className={`seg ${compact ? 'compact' : ''}`} role="tablist" aria-label={label}>
        {items.map((it) => it.to
          ? <Link key={it.key} to={it.to} role="tab" aria-selected={it.key === value} className={it.key === value ? 'on' : ''} replace>{it.label}</Link>
          : <button key={it.key} type="button" role="tab" aria-selected={it.key === value} className={it.key === value ? 'on' : ''} onClick={() => onChange?.(it.key)}>{it.label}</button>)}
      </div>
    </div>
  )
}

/** Wizard steps shown as a segmented bar: done ✓ · current · to do. */
export function StepSwitch({ steps, current, onPick }: { steps: string[]; current: number; onPick?: (i: number) => void }) {
  return (
    <div className="seg steps" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }} role="list">
      {steps.map((s, i) => (
        <span key={s} role="listitem" aria-current={i === current ? 'step' : undefined} className={i < current ? 'done' : i === current ? 'on' : ''}
          onClick={() => onPick && i < current && onPick(i)} style={onPick && i < current ? { cursor: 'pointer' } : undefined}>{s}</span>
      ))}
    </div>
  )
}

/** ‹ ऑक्टोबर 2026 ▾ ›  — tap the month to open a dropdown (pass `picker`), or step with the arrows. */
export function MonthNav({ label, onPrev, onNext, canPrev = true, canNext = true, open, onToggle, picker }: {
  label: string; onPrev: () => void; onNext: () => void; canPrev?: boolean; canNext?: boolean; open?: boolean; onToggle?: () => void; picker?: ReactNode
}) {
  const { t } = usePrefs()
  return (
    <>
      <div className="pad month-nav">
        <button type="button" className="ib sm" onClick={onPrev} disabled={!canPrev} aria-label={t(bi('मागचा महिना', 'Previous month'))}><ChevronLeft size={18} /></button>
        {onToggle
          ? <button type="button" className="month-label" aria-expanded={!!open} aria-haspopup="dialog" onClick={onToggle}><span aria-live="polite">{label}</span><ChevronDown size={18} /></button>
          : <b aria-live="polite">{label}</b>}
        <button type="button" className="ib sm" onClick={onNext} disabled={!canNext} aria-label={t(bi('पुढचा महिना', 'Next month'))}><ChevronRight size={18} /></button>
      </div>
      {open && picker}
    </>
  )
}

export function BackButton({ to, onClick, onBand = true }: { to?: string; onClick?: () => void; onBand?: boolean }) {
  const { t } = usePrefs()
  const label = t(bi('मागे', 'Back'))
  if (to) return <Link to={to} className={`ib sm ${onBand ? 'on-band' : ''}`} aria-label={label}><ChevronLeft size={18} /></Link>
  return <button type="button" className={`ib sm ${onBand ? 'on-band' : ''}`} onClick={onClick} aria-label={label}><ChevronLeft size={18} /></button>
}
