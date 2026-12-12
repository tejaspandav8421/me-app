import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { CalendarDays, Check, ChevronDown, ChevronUp, CircleCheck, Lightbulb, Play, TriangleAlert } from 'lucide-react'
import {
  BagsRow, Button, CalLegend, CropCard, dayNum, monthShort, GradeBadge, GradeChip, GradeTable, MiniGrades, MonthCalendar, Note, PeriodToggle, SectionHead, SlotStrip, bi, dayLabel, monthLong, shortDate, useData, usePrefs,
} from '@s4s/ui'
import { api, type CropQuality, type Improvement } from '@/api'
import { CROPS, cropVars } from '@/lib/crops'
import { BarTrend, LineTrend } from '@/components/Trends'
import { useWork } from './WorkLayout'

const GRADE_COLOR: Record<string, string> = { A: 'var(--color-green-text)', B: 'var(--color-warn-mark)', C: 'var(--color-alert)' }

/** One "My improvements" card: grade, crop and date, what went wrong, what to do, Got it + reel. */
function ImprovementCard({ x, onAck }: { x: Improvement; onAck: () => void }) {
  const { t, lang } = usePrefs()
  return (
    <div className={`imp-card ${x.acknowledged ? 'done' : ''}`}>
      <div className="meta">
        <GradeBadge grade={x.grade} />
        <span className="grow"><b className="s14" style={{ display: 'block' }}>{t(CROPS[x.crop].name)} · {shortDate(x.date, lang)}</b>{x.issue && <span className="s12" style={{ color: 'var(--color-warn)', fontWeight: 700 }}>{t(x.issue)}</span>}</span>
        {x.acknowledged && <span className="chip chip-ok mini"><Check size={13} strokeWidth={3} />{t(bi('समजले', 'Got it'))}</span>}
      </div>
      <p>{t(x.message)}</p>
      <div className="acts">
        {x.acknowledged ? <span /> : <Button size="sm" onClick={onAck}><Check size={17} strokeWidth={3} />{t(bi('समजले', 'Got it'))}</Button>}
        {x.reelId && <Link to={`/reel/${x.reelId}`} className="link-btn"><Play size={16} />{t(bi('रील पाहा', 'Watch reel'))} · 0:{x.reelSeconds}</Link>}
      </div>
    </div>
  )
}

/**
 * माझी गुणवत्ता · My quality (V4): grade + rank, Daily / MTD / YTD with the calendar (legend inside, folds away with it),
 * slots and the commodity-wise grade table, then the Quality trends graph, and "My improvements" at the end (#improvements scrolls to it).
 */
export function Quality() {
  const { t, lang } = usePrefs()
  const { hash } = useLocation()
  const { month, setSpeech, period, setPeriod } = useWork()
  const { data: q, setData } = useData(() => api.work.quality(month), [month])
  const [sel, setSel] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [showCal, setShowCal] = useState(false)
  const [allImp, setAllImp] = useState(false)
  const [trend, setTrend] = useState<'slot' | 'month'>('slot')
  useEffect(() => { if (q) { setSel(q.slots[q.slots.length - 1]?.id ?? ''); setOpen(null) } }, [q?.month]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (q && hash === '#improvements') requestAnimationFrame(() => document.getElementById('improvements')?.scrollIntoView({ block: 'start' }))
  }, [q?.month, hash]) // eslint-disable-line react-hooks/exhaustive-deps
  const slot = q?.slots.find((s) => s.id === sel)
  const ack = async (id: string) => {
    if (!q) return
    await api.acknowledgeImprovement(id)
    setData({ ...q, improvements: q.improvements.map((x) => (x.id === id ? { ...x, acknowledged: true } : x)) })
  }

  useEffect(() => {
    if (!q) return
    setSpeech(bi(`या महिन्याची गुणवत्ता श्रेणी ${q.grade}. ${q.rankOf} पैकी तुमचा क्रमांक ${q.rank}.`, `This month's quality grade is ${q.grade}. You are number ${q.rank} of ${q.rankOf}.`))
  }, [q, setSpeech])

  if (!q) return <div className="pad mt16"><div className="skeleton" style={{ height: 300 }} /></div>
  const head = period === 'ytd' ? { grade: q.ytd.grade, rank: q.ytd.rank, of: q.ytd.rankOf } : { grade: q.grade, rank: q.rank, of: q.rankOf }
  const prevM = q.trend.length > 1 ? q.trend[q.trend.length - 2] : null
  const best = q.slots.length ? q.slots.reduce((a, b) => (b.score > a.score ? b : a)) : null
  const trendNote = trend === 'slot'
    ? (best ? t(bi(`सर्वात चांगला स्लॉट: ${dayNum(best.date)} ${monthShort(best.date, 'mr')} (${best.score.toFixed(0)})`, `Best slot: ${dayNum(best.date)} ${monthShort(best.date, 'en')} (${best.score.toFixed(0)})`)) : '')
    : (prevM ? t(q.score >= prevM.score ? bi(`मागच्या महिन्यापेक्षा ${q.score - prevM.score} गुण जास्त`, `${q.score - prevM.score} points higher than last month`) : bi(`मागच्या महिन्यापेक्षा ${prevM.score - q.score} गुण कमी`, `${prevM.score - q.score} points lower than last month`)) : '')
  const rows = (period === 'ytd' ? q.ytd.crops : q.mtd).map((r) => ({ key: r.crop, name: t(CROPS[r.crop].name), icon: CROPS[r.crop].icon, a: r.a, b: r.b, c: r.c }))

  const Crop = ({ c, first }: { c: CropQuality; first: boolean }) => {
    const expanded = first || open === c.crop
    const sub = <>{t(bi(`${c.bags} बॅग`, `${c.bags} bags`))}{c.wetBags > 0 && <> · <span style={{ color: 'var(--color-warn)', fontWeight: 700 }}>{t(bi(`${c.wetBags} ओलसर`, `${c.wetBags} moist`))}</span></>}</>
    return (
      <CropCard icon={CROPS[c.crop].icon} name={t(CROPS[c.crop].name)} sub={expanded ? sub : undefined}
        style={{ ...cropVars(c.crop), ...(expanded ? {} : { padding: '10px 14px' }) }}
        onClick={first ? undefined : () => setOpen(open === c.crop ? null : c.crop)} expanded={expanded}
        right={<div className="row gap8"><GradeChip grade={c.grade} label={t(bi('श्रेणी', 'Grade'))} />{!first && (expanded ? <ChevronUp size={18} style={{ color: 'var(--color-grey)' }} /> : <ChevronDown size={18} style={{ color: 'var(--color-grey)' }} />)}</div>}>
        {expanded && (
          <>
            <MiniGrades items={[{ label: t(bi('ओलावा', 'Moisture')), grade: c.moisture }, { label: t(bi('रंग', 'Color')), grade: c.color }, { label: t(bi('आकार', 'Size')), grade: c.size }]} />
            <BagsRow total={c.bags} wet={c.wetBags} label={t(bi(`${c.bags} पैकी ${c.wetBags} बॅग ओलसर`, `${c.wetBags} of ${c.bags} bags moist`))} />
            {c.issue && <Note kind="warn" icon={<TriangleAlert size={18} />} style={{ marginTop: 10 }}>{t(c.issue)}</Note>}
            {c.recommendation && <Note kind="rec" icon={<CircleCheck size={18} />} style={{ marginTop: 10 }}><b>{t(bi('शिफारस:', 'Tip:'))}</b> {t(c.recommendation)}</Note>}
            {c.grade !== 'A' && <Link to="/learn" className="link-btn" style={{ marginTop: 10 }}><Play size={16} />{t(bi('शिकण्याच्या वाटेवर पाहा', 'Learn how on the learning road'))}</Link>}
          </>
        )}
      </CropCard>
    )
  }

  return (
    <>
      <div className="pad row between" style={{ marginTop: 10 }}>
        <div className="row gap12">
          <GradeBadge grade={head.grade} large />
          <div><span className="mut">{t(bi('गुणवत्ता श्रेणी', 'Quality grade'))}{period === 'ytd' ? ' · YTD' : period === 'mtd' ? ' · MTD' : ''}</span><div className="s13 m" style={{ marginTop: 2 }}>{t(bi('A सर्वोत्तम · C कमी', 'A best · C lowest'))}</div></div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className="mut">{t(bi('क्रमांक', 'Rank'))}</span>
          <div><b className="num" style={{ fontSize: 26 }}>#{head.rank}</b><small className="unit">/ {head.of}</small></div>
        </div>
      </div>

      <div className="pad row between" style={{ marginTop: 20, gap: 8 }}>
        {period === 'day'
          ? <b className="s15">{t(bi('दैनिक स्लॉट', 'Daily slots'))}</b>
          : <b className="s15">{period === 'mtd' ? `${monthLong(q.month, lang)} · ${t(bi('पीकनिहाय', 'by crop'))}` : `${q.month.slice(0, 4)} · ${t(bi('पीकनिहाय', 'by crop'))}`}</b>}
        <PeriodToggle value={period} onChange={setPeriod} />
      </div>

      {period === 'day' && (
        <>
          <div className="pad" style={{ marginTop: 12 }}>
            <div className="cal-card">
              <button type="button" className="cal-card-head" aria-expanded={showCal} onClick={() => setShowCal(!showCal)}>
                <CalendarDays size={20} />
                <span className="grow"><b style={{ display: 'block' }}>{monthLong(q.month, lang)} {q.month.slice(0, 4)}</b><span className="mut s12">{showCal ? t(bi('स्लॉटचा दिवस दाबा', 'Tap a slot day')) : t(bi('कॅलेंडर आणि एकूण स्लॉट बंद', 'Calendar and totals hidden'))}</span></span>
                <span className="mut s12">{showCal ? t(bi('लपवा', 'Hide')) : t(bi('दाखवा', 'Show'))}</span>
                {showCal ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {showCal && <MonthCalendar month={q.month} last={q.to} label={t(bi('गुणवत्तेचे कॅलेंडर', 'Quality calendar'))} selected={slot?.date}
                tones={Object.fromEntries(q.slots.map((s) => [s.date, s.grade]))} onSelect={(d) => { const s = q.slots.find((x) => x.date === d); if (s) { setSel(s.id); setOpen(null) } }}
                legend={<CalLegend label={t(bi('श्रेणीनुसार स्लॉट', 'Slots by grade'))} items={(['A', 'B', 'C'] as const).map((g) => {
                  const n = q.slots.filter((x) => x.grade === g).length
                  return { tone: g, label: t(bi(`श्रेणी ${g}`, `Grade ${g}`)), count: n, unit: t(bi('स्लॉट', n === 1 ? 'slot' : 'slots')) }
                })} />} />}
            </div>
          </div>
          <div className="pad" style={{ marginTop: 14 }}><span className="mut s12">{t(bi('SFG स्लॉट', 'SFG slots'))}</span></div>
          <div style={{ marginTop: 6 }}>
            <SlotStrip label={t(bi('स्लॉट निवडा', 'Pick a slot'))} selected={sel} onSelect={(id) => { setSel(id); setOpen(null) }}
              slots={q.slots.map((s) => ({ id: s.id, label: shortDate(s.date, lang), grade: s.grade }))} />
          </div>
          {slot && <div className="pad row between" style={{ marginTop: 16 }}><b className="s15">{dayLabel(slot.date, lang)}</b><span className="mut s12">{t(bi('दैनिक स्लॉट तपासणी', 'Daily slot inspection'))}</span></div>}
          <div className="pad col gap10" style={{ marginTop: 10 }}>
            {slot?.crops.map((c, i) => <Crop key={c.crop} c={c} first={i === 0} />)}
          </div>
        </>
      )}

      {period !== 'day' && (
        <div className="pad" style={{ marginTop: 12 }}>
          <div className="card" style={{ padding: '14px 16px 6px' }}>
            <GradeTable rows={rows} cropLabel={t(bi('पीक', 'Crop'))} totalLabel={t(bi('एकूण', 'Total'))} bagsLabel={t(bi('बॅग', 'Bags'))} />
          </div>
          <div className="mut s12" style={{ marginTop: 8 }}>
            {period === 'mtd' ? t(bi(`${shortDate(q.from, 'mr')} – ${shortDate(q.to, 'mr')} मधील सर्व स्लॉटच्या बॅग`, `Bags from every slot, ${shortDate(q.from, 'en')} – ${shortDate(q.to, 'en')}`))
              : t(bi(`${shortDate(q.ytd.from, 'mr')} – ${shortDate(q.ytd.to, 'mr')} मधील सर्व स्लॉटच्या बॅग`, `Bags from every slot, ${shortDate(q.ytd.from, 'en')} – ${shortDate(q.ytd.to, 'en')}`))}
          </div>
        </div>
      )}

      <div className="pad" style={{ marginTop: 24 }}>
        {(() => {
          const bands = q.gradeBands?.length ? q.gradeBands.map((b) => ({ value: b.min, label: b.label })) : [{ value: 85, label: 'A' }, { value: 70, label: 'B' }]
          const bandStr = bands.map((b) => `${b.label} ≥ ${b.value}`).join(' · ')
          return (
            <section className="trend-card" aria-label={t(bi('गुणवत्ता कल', 'Quality trends'))}>
              <div className="row between"><b className="s15">{t(bi('गुणवत्ता कल', 'Quality trends'))}</b><span className="mut s12">{t(bi(`गुण 0–100 · ${bandStr}`, `Score 0–100 · ${bandStr}`))}</span></div>
              <div className="trend-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={trend === 'slot'} onClick={() => setTrend('slot')}>{t(bi('स्लॉटनुसार', 'Slot-wise'))}</button>
                <button type="button" role="tab" aria-selected={trend === 'month'} onClick={() => setTrend('month')}>{t(bi('महिन्यानुसार', 'Month on month'))}</button>
              </div>
              {trend === 'slot' ? (
                <BarTrend key={`s-${q.month}`} ariaLabel={t(bi('स्लॉटनुसार गुण', 'Score by slot'))} min={50} max={100} bands={bands}
                  points={q.slots.map((x) => ({ key: x.id, label: `${dayNum(x.date)} ${monthShort(x.date, lang)}`, sub: x.grade, value: x.score, display: x.score.toFixed(0), color: GRADE_COLOR[x.grade] }))} />
              ) : (
                <LineTrend key={`m-${q.month}`} ariaLabel={t(bi('महिन्यानुसार गुण', 'Score by month'))} min={60} max={100} bands={bands}
                  points={q.trend.map((x) => ({ key: x.month, label: monthShort(x.month, lang), sub: x.grade, value: x.score, display: `${x.score}`, color: GRADE_COLOR[x.grade] }))} />
              )}
              <div className="mut s12" style={{ marginTop: 8 }}>{trendNote}</div>
            </section>
          )
        })()}
      </div>

      {q.improvements.length > 0 && (() => {
        const list = [...q.improvements].sort((a, b) => Number(a.acknowledged) - Number(b.acknowledged))
        const open = q.improvements.filter((x) => !x.acknowledged).length
        return (
          <section className="pad col gap8" style={{ marginTop: 26, scrollMarginTop: 12 }} id="improvements" aria-label={t(bi('माझ्या सुधारणा', 'My improvements'))}>
            <SectionHead icon={<Lightbulb size={20} />} title={t(bi('माझ्या सुधारणा', 'My improvements'))}
              sub={open ? t(bi(`${monthLong(q.month, 'mr')} · ${open} बाकी`, `${monthLong(q.month, 'en')} · ${open} to do`)) : t(bi('सर्व पाहिल्या, छान!', 'All seen, well done!'))}
              right={<span className="count-badge">{q.improvements.length}</span>} />
            <div className="imp-list">
              {(allImp ? list : list.slice(0, 2)).map((x) => <ImprovementCard key={x.id} x={x} onAck={() => void ack(x.id)} />)}
            </div>
            {list.length > 2 && (
              <button type="button" className="more-btn" aria-expanded={allImp} onClick={() => setAllImp(!allImp)}>
                {allImp ? t(bi('कमी दाखवा', 'Show less')) : t(bi(`आणखी ${list.length - 2} सुधारणा पाहा`, `See ${list.length - 2} more`))}{allImp ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            )}
          </section>
        )
      })()}
    </>
  )
}
