import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, BadgeCheck, CircleMinus, Zap } from 'lucide-react'
import {
  BrandIcon, CropChips, HideMoneyButton, Money, bi, dayNum, monthLong, monthShort, useData, usePrefs, type Bi,
} from '@s4s/ui'
import { api, type CropKey, type EarningsMonth } from '@/api'
import { CROPS } from '@/lib/crops'
import { BarTrend } from '@/components/Trends'
import { useWork } from './WorkLayout'

/**
 * Earning categories, each with its own colour (checked for colour-blind separation) and icon.
 * Deduction is not a category colour: it uses the amber "attention" mark and always shows a minus sign.
 */
type Cat = 'processing' | 'electricity' | 'quality'
const CATS: { key: Cat; label: Bi; short: Bi; color: string; icon: ReactNode }[] = [
  { key: 'processing', label: bi('प्रक्रिया रक्कम', 'Processing amount'), short: bi('प्रक्रिया', 'Processing'), color: '#336826', icon: <BrandIcon name="r2c9" size={22} /> },
  { key: 'electricity', label: bi('वीज शुल्क', 'Electricity charge'), short: bi('वीज', 'Electricity'), color: '#0E8AA0', icon: <Zap size={19} /> },
  { key: 'quality', label: bi('गुणवत्ता रक्कम', 'Quality amount'), short: bi('गुणवत्ता', 'Quality'), color: '#8DB92E', icon: <BadgeCheck size={19} /> },
]

type Sum = { processing: number; electricity: number; quality: number; deduction: number; kg: number; gross: number; total: number; note: string }

/**
 * माझी कमाई · My earnings (V2.1, option A "category cards" chosen):
 * dark net-earnings card (kg, average ₹/kg, change vs last month) → crop filter → one card per earning category
 * (share of gross, ₹/kg, share bar) + an amber deduction card → the formula line → V3 (W-4): month-on-month net earnings.
 * The month dropdown sits in the Work layout; Hide ₹ masks every amount and rate.
 */
export function Earnings() {
  const { t, lang, hideMoney } = usePrefs()
  const { month, setSpeech } = useWork()
  const { data: e } = useData(() => api.work.earnings(month), [month])
  const [crop, setCrop] = useState<'all' | CropKey>('all')
  useEffect(() => { setCrop('all') }, [month])

  const sum = useMemo<Sum>(() => {
    const rows = e ? (crop === 'all' ? e.crops : e.crops.filter((c) => c.crop === crop)) : []
    const add = (k: 'processing' | 'electricity' | 'quality' | 'deduction' | 'kg') => rows.reduce((a, c) => a + c[k], 0)
    const gross = add('processing') + add('electricity') + add('quality')
    const notes = rows.filter((c) => c.deduction && c.deductionNote).map((c) => t(c.deductionNote!))
    return { processing: add('processing'), electricity: add('electricity'), quality: add('quality'), deduction: add('deduction'), kg: add('kg'), gross, total: gross - add('deduction'), note: notes.join(' · ') }
  }, [e, crop, t])

  useEffect(() => {
    if (!e) return
    setSpeech(bi(`या महिन्याची कमाई ${sum.total} रुपये.`, `Your earnings this month are ${sum.total} rupees.`))
  }, [e, sum.total, setSpeech])

  if (!e) return <div className="pad mt16"><div className="skeleton" style={{ height: 300 }} /></div>
  const kgU = t(bi('किलो', 'kg'))
  const rate = (v: number) => (sum.kg ? (hideMoney ? `₹ ••/${kgU}` : `₹${(v / sum.kg).toFixed(2)}/${kgU}`) : '')
  const span = `${dayNum(e.from)}–${dayNum(e.to)} ${monthShort(e.to, lang)}`
  const prev = e.trend.length > 1 ? e.trend[e.trend.length - 2] : null
  const delta = crop === 'all' && prev ? sum.total - prev.net : null
  const ctx: Ctx = { e, sum, rate, span, kgU, delta, prevMonth: prev?.month ?? null, allCrops: crop === 'all' }

  const chips = (
    <CropChips label={t(bi('पीक निवडा', 'Pick a crop'))} value={crop} onChange={setCrop}
      items={[{ key: 'all' as const, label: t(bi('सर्व पिके', 'All crops')) }, ...e.crops.map((c) => ({ key: c.crop, label: t(CROPS[c.crop].name), icon: CROPS[c.crop].icon, color: CROPS[c.crop].color }))]} />
  )

  return (
    <div className="earn">
      <CategoryCards c={ctx} chips={chips} />
      <div className="pad" style={{ marginTop: 14 }}>
        <section className="trend-card" aria-label={t(bi('महिन्यानुसार कमाई', 'Earnings by month'))}>
          <div className="row between"><b className="s15">{t(bi('महिन्यानुसार कमाई', 'Month-on-month earnings'))}</b><span className="mut s12">{t(bi('सर्व पिके · निव्वळ', 'All crops · net'))}</span></div>
          <BarTrend key={e.month} ariaLabel={t(bi('महिन्यानुसार निव्वळ कमाई', 'Net earnings by month'))} min={0}
            points={e.trend.map((x, i) => ({ key: x.month, label: monthShort(x.month, lang), value: x.net, display: hideMoney ? '₹ ••••' : `₹${x.net.toLocaleString('en-IN')}`, color: i === e.trend.length - 1 ? 'var(--color-green-text)' : '#8FB884' }))} />
          {prev && <div className="mut s12" style={{ marginTop: 8 }}>{t(bi(`सरासरी (${e.trend.length} महिने): `, `Average (${e.trend.length} months): `))}<b style={{ color: 'var(--color-charcoal)' }}>{hideMoney ? '₹ ••••' : `₹${Math.round(e.trend.reduce((a, x) => a + x.net, 0) / e.trend.length).toLocaleString('en-IN')}`}</b></div>}
        </section>
      </div>
    </div>
  )
}

type Ctx = { e: EarningsMonth; sum: Sum; rate: (v: number) => string; span: string; kgU: string; delta: number | null; prevMonth: string | null; allCrops: boolean }

/** "↑ ₹540 more than September" — shown only for all crops. */
function Delta({ c, onDark }: { c: Ctx; onDark?: boolean }) {
  const { t, lang } = usePrefs()
  if (c.delta === null || !c.prevMonth) return null
  const up = c.delta >= 0
  const m = monthLong(c.prevMonth, lang)
  return (
    <span className={`delta ${up ? 'up' : 'down'} ${onDark ? 'on-dark' : ''}`}>
      {up ? <ArrowUpRight size={15} strokeWidth={2.6} /> : <ArrowDownRight size={15} strokeWidth={2.6} />}
      <Money value={Math.abs(c.delta)} /> {t(up ? bi(`${m} पेक्षा जास्त`, `more than ${m}`) : bi(`${m} पेक्षा कमी`, `less than ${m}`))}
    </span>
  )
}

/* ------------------------------------------------------------------ category cards */
function CategoryCards({ c, chips }: { c: Ctx; chips: ReactNode }) {
  const { t } = usePrefs()
  const { sum } = c
  return (
    <>
      <div className="pad" style={{ marginTop: 6 }}>
        <div className="tile dark earn-hero">
          <div className="row between">
            <span className="lime s13 m">{t(bi('निव्वळ कमाई', 'Net earnings'))} · {c.span}</span>
            <HideMoneyButton className="" style={{ color: '#fff', opacity: 0.75, display: 'flex' }} />
          </div>
          <div className="num big-money"><Money value={sum.total} /></div>
          <div className="row gap6 wrap">
            <span className="hero-pill">{sum.kg.toLocaleString('en-IN')} {c.kgU}</span>
            <span className="hero-pill">{t(bi('सरासरी', 'Avg'))} {c.rate(sum.total)}</span>
          </div>
          <div style={{ marginTop: 10 }}><Delta c={c} onDark /></div>
        </div>
      </div>
      <div className="pad" style={{ marginTop: 14 }}>{chips}</div>
      <div className="pad cat-grid" style={{ marginTop: 12 }}>
        {CATS.map((k) => {
          const v = sum[k.key]
          const share = sum.gross ? Math.round((v / sum.gross) * 100) : 0
          return (
            <div key={k.key} className="cat-card" style={{ ['--cat' as string]: k.color }}>
              <div className="row between"><span className="cat-icon">{k.icon}</span><span className="cat-share">{share}%</span></div>
              <span className="cat-label">{t(k.label)}</span>
              <b className="num cat-amt">+<Money value={v} /></b>
              <span className="rate-pill">{c.rate(v)}</span>
              <span className="cat-bar"><i style={{ width: `${share}%` }} /></span>
            </div>
          )
        })}
        <div className={`cat-card minus ${sum.deduction ? '' : 'zero'}`}>
          <div className="row between"><span className="cat-icon"><CircleMinus size={19} /></span></div>
          <span className="cat-label">{t(bi('कपात', 'Deduction'))}</span>
          <b className="num cat-amt">−<Money value={sum.deduction} /></b>
          <span className="s12 m" style={{ lineHeight: 1.35 }}>{sum.deduction ? sum.note : t(bi('या महिन्यात कपात नाही', 'No deduction this month'))}</span>
        </div>
      </div>
    </>
  )
}
