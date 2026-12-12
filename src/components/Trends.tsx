import { useState } from 'react'
import { usePrefs } from '@s4s/ui'

/**
 * V3 small bar / line charts for trends (W-3, W-4). One series, so no legend: the title names it.
 * Every mark is a button: tap it to see its value (also read out by screen readers). The latest point is labelled by default.
 */
export type TrendPoint = { key: string; label: string; value: number; display: string; color?: string; sub?: string }

export function BarTrend({ points, min = 0, max, bands, ariaLabel, height = 150 }: {
  points: TrendPoint[]; min?: number; max?: number; bands?: { value: number; label: string }[]; ariaLabel: string; height?: number
}) {
  const [pick, setPick] = useState(points.length - 1)
  const top = max ?? Math.max(...points.map((p) => p.value)) * 1.08
  const y = (v: number) => Math.max(4, ((v - min) / (top - min)) * 100)
  return (
    <div className="trend-chart" role="group" aria-label={ariaLabel}>
      <div className="tc-plot" style={{ height }}>
        {bands?.map((b) => <span key={b.label} className="tc-band" style={{ bottom: `${y(b.value)}%` }}><em>{b.label}</em></span>)}
        <div className="tc-bars" style={{ gridTemplateColumns: `repeat(${points.length}, 1fr)` }}>
          {points.map((p, i) => (
            <button key={p.key} type="button" className="tc-col" aria-pressed={i === pick} aria-label={`${p.label}: ${p.display}`} onClick={() => setPick(i)}>
              <span className="tc-val" style={{ bottom: `calc(${y(p.value)}% + 4px)` }}>{i === pick ? p.display : ''}</span>
              <span className="tc-bar" style={{ height: `${y(p.value)}%`, background: p.color ?? 'var(--color-green-text)', opacity: i === pick ? 1 : 0.55 }} />
            </button>
          ))}
        </div>
      </div>
      <div className="tc-labels" style={{ gridTemplateColumns: `repeat(${points.length}, 1fr)` }}>
        {points.map((p, i) => <span key={p.key} className={i === pick ? 'on' : ''}>{p.label}{p.sub && <small>{p.sub}</small>}</span>)}
      </div>
    </div>
  )
}

export function LineTrend({ points, min, max, bands, ariaLabel, height = 150 }: {
  points: TrendPoint[]; min: number; max: number; bands?: { value: number; label: string }[]; ariaLabel: string; height?: number
}) {
  const { lang } = usePrefs()
  const [pick, setPick] = useState(points.length - 1)
  const W = 300, H = 100
  const x = (i: number) => (points.length === 1 ? W / 2 : 14 + (i * (W - 28)) / (points.length - 1))
  const y = (v: number) => H - ((v - min) / (max - min)) * H
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')
  return (
    <div className="trend-chart" role="group" aria-label={ariaLabel} lang={lang}>
      <div className="tc-plot" style={{ height }}>
        {bands?.map((b) => <span key={b.label} className="tc-band" style={{ bottom: `${((b.value - min) / (max - min)) * 100}%` }}><em>{b.label}</em></span>)}
        <svg viewBox={`0 -8 ${W} ${H + 16}`} preserveAspectRatio="none" className="tc-svg" aria-hidden="true">
          <path d={d} fill="none" stroke="var(--color-green-text)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        {points.map((p, i) => (
          <button key={p.key} type="button" className="tc-dot" aria-pressed={i === pick} aria-label={`${p.label}: ${p.display}`} onClick={() => setPick(i)}
            style={{ left: `${(x(i) / W) * 100}%`, bottom: `${(1 - (y(p.value) + 8) / (H + 16)) * 100}%` }}>
            <i style={{ background: p.color ?? 'var(--color-green-text)' }} />
            {i === pick && <span className="tc-tip">{p.display}</span>}
          </button>
        ))}
      </div>
      <div className="tc-labels" style={{ gridTemplateColumns: `repeat(${points.length}, 1fr)` }}>
        {points.map((p, i) => <span key={p.key} className={i === pick ? 'on' : ''}>{p.label}{p.sub && <small>{p.sub}</small>}</span>)}
      </div>
    </div>
  )
}
