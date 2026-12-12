import { Fragment, useEffect, useRef, type ReactNode } from 'react'
import { CloudRain } from 'lucide-react'
import { usePrefs, addMonths, bi, dayNum, daysInMonth, monthShort, yearNum, type Lang } from '../lib/i18n'
import { BrandIcon, type BrandIconName } from './core'
import type { Grade } from './data'

/* ------------------------------------------------------------------ month dropdown */
const MONTH_KEYS = (year: number) => Array.from({ length: 12 }, (_, m) => `${year}-${String(m + 1).padStart(2, '0')}-01`)

/** Year chips, "this month", and a 4 × 3 month grid. Months outside [min, max] are disabled. */
export function MonthPicker({ value, min, max, current, onPick }: { value: string; min: string; max: string; current: string; onPick: (month: string) => void }) {
  const { t, lang } = usePrefs()
  const years: number[] = []
  for (let y = yearNum(max); y >= yearNum(min); y--) years.push(y)
  const shown = yearNum(value)
  return (
    <div className="month-picker" role="dialog" aria-label={t(bi('महिना निवडा', 'Pick a month'))}>
      <div className="years">
        {years.map((y) => {
          const first = MONTH_KEYS(y).find((k) => k >= min && k <= max)
          return <button key={y} type="button" aria-pressed={y === shown} onClick={() => first && onPick(y === yearNum(max) ? max : first)}>{y}</button>
        })}
        <button type="button" className="current" onClick={() => onPick(current)}>{t(bi('चालू महिना', 'Current month'))}</button>
      </div>
      <div className="grid">
        {MONTH_KEYS(shown).map((k) => (
          <button key={k} type="button" disabled={k < min || k > max} aria-pressed={k === value} onClick={() => onPick(k)}>{monthShort(k, lang)}</button>
        ))}
      </div>
    </div>
  )
}

/**
 * V4: the month switcher as one strip — every month with data from `min` to `max`; the picked month's year on the left,
 * a small year mark where the year changes, the picked month in charcoal and scrolled into view, a dot under the current month. One tap, nothing opens or pushes the page down.
 */
export function MonthStrip({ value, min, max, current, onPick }: { value: string; min: string; max: string; current?: string; onPick: (month: string) => void }) {
  const { t, lang } = usePrefs()
  const track = useRef<HTMLDivElement | null>(null)
  const months: string[] = []
  for (let m = min; m <= max; m = addMonths(m, 1)) months.push(m)
  useEffect(() => {
    const el = track.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    const tr = track.current
    if (el && tr) tr.scrollTo({ left: el.offsetLeft - tr.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' })
  }, [value])
  return (
    <div className="pad month-strip">
      <div className="ms-box">
        <span className="ms-now-year" aria-hidden="true">{yearNum(value)}</span>
        <div className="ms-track" ref={track} role="radiogroup" aria-label={t(bi('महिना निवडा', 'Pick a month'))}>
        {months.map((m, i) => (
          <Fragment key={m}>
            {i > 0 && m.slice(5, 7) === '01' && <span className="ms-year" aria-hidden="true">{yearNum(m)}</span>}
            <button type="button" role="radio" aria-checked={m === value} className="ms-month" onClick={() => onPick(m)} aria-label={`${monthShort(m, lang)} ${yearNum(m)}`}>
              {monthShort(m, lang)}{m === current && <i className="ms-now" aria-hidden="true" />}
            </button>
          </Fragment>
        ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Daily / MTD / YTD */
export type Period = 'day' | 'mtd' | 'ytd'
export const PERIOD_LABEL: Record<Period, { mr: string; en: string }> = { day: bi('दिवस', 'Daily'), mtd: bi('महिना', 'MTD'), ytd: bi('वर्ष', 'YTD') }
export function PeriodToggle({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { t } = usePrefs()
  return (
    <div className="period" role="radiogroup" aria-label={t(bi('कालावधी', 'Period'))}>
      {(['day', 'mtd', 'ytd'] as Period[]).map((p) => <button key={p} type="button" role="radio" aria-checked={value === p} aria-pressed={value === p} onClick={() => onChange(p)}>{t(PERIOD_LABEL[p])}</button>)}
    </div>
  )
}

/* ------------------------------------------------------------------ colour-coded month calendar */
export type DayTone = 'ok' | 'warn' | 'alert' | 'weather' | 'plain' | Grade
const WEEK: Record<Lang, string[]> = { mr: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] }

/**
 * A month grid (Sunday first). `tones` colours each day (tinted cell + a dot; `weather` days get a rain cloud);
 * days after `last` show as future. V3: pass `legend` to print the labels inside the calendar, under the grid.
 */
export function MonthCalendar({ month, tones, selected, onSelect, last, today, label, legend }: {
  month: string; tones: Record<string, DayTone | undefined>; selected?: string; onSelect?: (date: string) => void; last?: string; today?: string; label: string; legend?: ReactNode
}) {
  const { lang } = usePrefs()
  const lead = new Date(`${month}T00:00:00Z`).getUTCDay()
  const n = daysInMonth(month)
  const cells: ReactNode[] = Array.from({ length: lead }, (_, i) => <span key={`b${i}`} className="cal-day blank" />)
  for (let d = 1; d <= n; d++) {
    const date = `${month.slice(0, 8)}${String(d).padStart(2, '0')}`
    const future = !!last && date > last
    const tone = tones[date]
    const cls = `cal-day ${future ? 'future' : tone ? `t-${tone}` : ''} ${selected === date ? 'sel' : ''} ${today === date ? 'today' : ''}`
    const inner = <><b>{d}</b>{tone && !future && (tone === 'weather' ? <CloudRain className="mark" size={12} strokeWidth={2.6} aria-hidden="true" /> : <i className="dot" />)}</>
    cells.push(onSelect && tone && !future
      ? <button key={date} type="button" className={cls} aria-pressed={selected === date} aria-label={`${dayNum(date)}`} onClick={() => onSelect(date)}>{inner}</button>
      : <span key={date} className={cls}>{inner}</span>)
  }
  return (
    <div className="cal" role="group" aria-label={label}>
      <div className="cal-head">{WEEK[lang].map((w, i) => <span key={i}>{w}</span>)}</div>
      <div className="cal-grid">{cells}</div>
      {legend}
    </div>
  )
}

/** V3: the calendar's labels with day counts, printed inside the calendar (2 × 2). */
export function CalLegend({ items, label }: { items: { tone: DayTone; label: string; count?: number; unit?: string }[]; label: string }) {
  return (
    <div className="cal-legend" role="list" aria-label={label}>
      {items.map((x) => (
        <span key={x.tone} className={`cl-item t-${x.tone}`} role="listitem">
          <span className="cl-sw">{x.tone === 'weather' ? <CloudRain size={12} strokeWidth={2.6} /> : <i />}</span>
          <span className="cl-lab">{x.label}</span>
          {x.count != null && <b className="num">{x.count}{x.unit && <small> {x.unit}</small>}</b>}
        </span>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ crop stock card (processing) */
export type StockTile = { label: string; value: ReactNode; unit?: string; icon?: BrandIconName }
/** Crop card with stock tiles on a faded picture and a wastage bar against the limit. */
export function StockCard({ icon, name, chip, main, mainLabel, tiles, wastage, accent }: {
  icon: BrandIconName; name: string; chip?: string; main: ReactNode; mainLabel: string; tiles: StockTile[]
  wastage: { label: string; pct: number; kg: number; limit: number; unit: string; limitLabel: string }
  /** V3: the crop's theme colour and tint. */
  accent?: { color: string; tint: string }
}) {
  const over = wastage.pct > wastage.limit
  const scale = Math.max(wastage.limit * 1.6, wastage.pct * 1.1)
  return (
    <div className={`stock-card ${accent ? 'themed' : ''}`} style={accent ? { ['--crop' as string]: accent.color, ['--crop-tint' as string]: accent.tint } : undefined}>
      <div className="stock-head">
        <span className="crop-icon"><BrandIcon name={icon} size={28} /></span>
        <div><b className="s16">{name}</b>{chip && <div><span className="live-chip">{chip}</span></div>}</div>
        <div className="main"><b className="num">{main}</b><span>{mainLabel}</span></div>
      </div>
      <div className="stock-grid">
        {tiles.map((x) => (
          <div key={x.label} className="stock-tile">
            {x.icon && <BrandIcon name={x.icon} size={44} className="bg-icon" />}
            <span>{x.label}</span><b className="num">{x.value}{x.unit && <small>{x.unit}</small>}</b>
          </div>
        ))}
        <div className="stock-tile waste wide">
          <div className="row between"><span>{wastage.label}</span><b className="num" style={{ fontSize: 15, color: over ? 'var(--color-alert)' : undefined }}>{wastage.pct.toFixed(1)}%<small>({wastage.kg.toFixed(1)} {wastage.unit})</small></b></div>
          <div className="waste-bar"><i className={over ? 'over' : ''} style={{ width: `${Math.min(100, (wastage.pct / scale) * 100)}%` }} /><em style={{ left: `${(wastage.limit / scale) * 100}%` }} /></div>
          <div className="waste-legend"><span>0%</span><span>{wastage.limitLabel} {wastage.limit.toFixed(1)}%</span></div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ grades */
export function MiniGrades({ items }: { items: { label: string; grade: Grade | 'D' }[] }) {
  return (
    <div className="mini-grades">
      {items.map((x) => <span key={x.label} className="mini-grade">{x.label}<b className={`grade-${x.grade}`}>{x.grade}</b></span>)}
    </div>
  )
}

/** Commodity-wise A / B / C bags with a total row and a split bar per crop. */
export function GradeTable({ rows, cropLabel, totalLabel, bagsLabel }: { rows: { key: string; name: string; icon: BrandIconName; a: number; b: number; c: number }[]; cropLabel: string; totalLabel: string; bagsLabel: string }) {
  const sum = rows.reduce((t, r) => ({ a: t.a + r.a, b: t.b + r.b, c: t.c + r.c }), { a: 0, b: 0, c: 0 })
  const pct = (n: number, all: number) => (all ? Math.round((n / all) * 100) : 0)
  return (
    <table className="grade-table">
      <thead><tr><th>{cropLabel}</th>{(['A', 'B', 'C'] as const).map((g) => <th key={g}><span className={`grade-badge grade-${g}`}>{g}</span></th>)}<th>{bagsLabel}</th></tr></thead>
      <tbody>
        {rows.map((r) => {
          const all = r.a + r.b + r.c
          return (
            <tr key={r.key}>
              <td>
                <span className="row gap8"><BrandIcon name={r.icon} size={24} />{r.name}</span>
                <span className="grade-split"><i className="grade-A" style={{ width: `${pct(r.a, all)}%` }} /><i className="grade-B" style={{ width: `${pct(r.b, all)}%` }} /><i className="grade-C" style={{ width: `${pct(r.c, all)}%` }} /></span>
              </td>
              <td>{r.a}<small>{pct(r.a, all)}%</small></td><td>{r.b}<small>{pct(r.b, all)}%</small></td><td>{r.c}<small>{pct(r.c, all)}%</small></td><td>{all}</td>
            </tr>
          )
        })}
        <tr className="total"><td>{totalLabel}</td><td>{sum.a}</td><td>{sum.b}</td><td>{sum.c}</td><td>{sum.a + sum.b + sum.c}</td></tr>
      </tbody>
    </table>
  )
}
