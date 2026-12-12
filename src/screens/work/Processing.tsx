import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, BarChart3 as ChartColumn, ChevronDown, ChevronUp, CircleSlash, CloudRain, PackageOpen, Sprout } from 'lucide-react'
import {
  BrandIcon, CalLegend, CropChips, MonthCalendar, Note, PeriodToggle, SectionHead, StockCard, bi, dayLabel, dayNum, kg, monthLong, monthShort, shortDate, useData, usePrefs,
  type DayTone,
} from '@s4s/ui'
import { api, type CropKey, type CropProcessing, type RmStatus } from '@/api'
import { CROPS } from '@/lib/crops'
import { useWork } from './WorkLayout'

const TONE: Record<RmStatus, DayTone> = { processed: 'ok', idle: 'warn', none: 'alert', weather: 'weather' }
const STATUS: Record<RmStatus, { kind: string; label: { mr: string; en: string } }> = {
  processed: { kind: 'ok', label: bi('प्रक्रिया झाली', 'Processed') },
  idle: { kind: 'warn', label: bi('RM पडून', 'RM idle') },
  none: { kind: 'alert', label: bi('RM नाही', 'No RM') },
  weather: { kind: 'weather', label: bi('हवामानामुळे बंद', 'Weather off') },
}
const ORDER: RmStatus[] = ['processed', 'idle', 'none', 'weather']
type Filter = 'all' | CropKey

/** All crops added together: stock carries per crop, so opening / closing add up; wastage is re-worked from kilos. */
function overall(crops: CropProcessing[]) {
  const add = (k: keyof Omit<CropProcessing, 'crop' | 'wastagePct'>) => Math.round(crops.reduce((a, c) => a + c[k], 0) * 10) / 10
  const rmIn = add('rmInKg'), done = add('rmProcessedKg')
  return { opening: add('openingKg'), inward: add('inwardKg'), processed: done, sfg: add('sfgDispatchKg'), closing: add('closingKg'), wasteKg: Math.round((rmIn - done) * 10) / 10, wastePct: rmIn ? Math.round(((rmIn - done) / rmIn) * 1000) / 10 : 0 }
}

/**
 * माझी प्रक्रिया · My processing (V3)
 * Date + Daily / MTD / YTD → calendar card (W-1: weather-off days, the legend with day counts inside the calendar;
 * V4: the legend folds away with the calendar)
 * → crop filter (Overall · Onion · Ginger) → Commodity-wise stock cards → Overall (six tiles, with the crop split).
 * W-2: every crop keeps its theme colour on chips, cards and totals.
 */
export function Processing() {
  const { t, lang } = usePrefs()
  const { month, setSpeech, period, setPeriod } = useWork()
  const { data: p } = useData(() => api.work.processing(month), [month])
  const [sel, setSel] = useState('')
  const [showCal, setShowCal] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  useEffect(() => { if (p) setSel([...p.days].reverse().find((d) => d.rm === 'processed')?.date ?? p.days[p.days.length - 1].date) }, [p])
  useEffect(() => { setFilter('all') }, [month])
  const day = useMemo(() => p?.days.find((d) => d.date === sel), [p, sel])

  useEffect(() => {
    if (!p) return
    setSpeech(bi(`या महिन्यात ${p.processedKg} किलो प्रक्रिया. ${p.daysProcessed} दिवस. वाया ${p.wastagePct} टक्के.`, `This month ${p.processedKg} kilos processed over ${p.daysProcessed} days. Wastage ${p.wastagePct} percent.`))
  }, [p, setSpeech])

  if (!p) return <div className="pad mt16"><div className="skeleton" style={{ height: 300 }} /></div>
  const kgU = t(bi('किलो', 'kg'))
  const span = `${dayNum(p.from)}–${dayNum(p.to)} ${monthShort(p.to, lang)}`
  const crops: CropProcessing[] = period === 'day' ? day?.crops ?? [] : period === 'mtd' ? p.mtd : p.ytd.crops
  const cropKeys = [...new Set([...p.mtd, ...p.ytd.crops].map((c) => c.crop))]
  const shown = filter === 'all' ? crops : crops.filter((c) => c.crop === filter)
  const all = overall(crops)
  const heading = period === 'day' && day ? dayLabel(day.date, lang) : period === 'mtd' ? monthLong(p.month, lang) : t(bi('या वर्षी', 'This year'))
  const sub = period === 'day' ? t(bi('दिवसाची प्रक्रिया', 'Daily output')) : period === 'mtd' ? `MTD · ${span}` : `YTD · ${shortDate(p.ytd.from, lang)} – ${shortDate(p.ytd.to, lang)}`
  const status = period === 'day' && day ? STATUS[day.rm] : null
  /** Category-wise totals (days per status), shown as the calendar's legend. */
  const counts = p.days.filter((d) => d.date <= p.to).reduce((a, d) => ({ ...a, [d.rm]: a[d.rm] + 1 }), { processed: 0, idle: 0, none: 0, weather: 0 } as Record<RmStatus, number>)
  const dayU = (n: number) => t(bi('दिवस', n === 1 ? 'day' : 'days'))
  const legend = <CalLegend label={t(bi('प्रकारानुसार एकूण दिवस', 'Category-wise totals'))} items={ORDER.map((k) => ({ tone: TONE[k], label: t(STATUS[k].label), count: counts[k], unit: dayU(counts[k]) }))} />

  return (
    <>
      <div className="pad row between" style={{ marginTop: 8, gap: 8, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <b className="s18" style={{ display: 'block', lineHeight: 1.2 }}>{heading}</b>
          <div className="row gap6 wrap" style={{ marginTop: 4 }}>
            <span className="mut s12">{sub}</span>
            {status && <span className={`status-chip ${status.kind}`}>{t(status.label)}</span>}
          </div>
        </div>
        <PeriodToggle value={period} onChange={setPeriod} />
      </div>

      {period !== 'ytd' && (
        <div className="pad" style={{ marginTop: 12 }}>
          <div className="cal-card">
            <button type="button" className="cal-card-head" aria-expanded={showCal} onClick={() => setShowCal(!showCal)}>
              <CalendarDays size={20} />
              <span className="grow"><b style={{ display: 'block' }}>{monthLong(p.month, lang)} {p.month.slice(0, 4)}</b><span className="mut s12">{showCal ? t(bi('दिवस दाबा · खाली एकूण दिवस', 'Tap a day · totals below')) : t(bi('कॅलेंडर आणि एकूण दिवस बंद', 'Calendar and totals hidden'))}</span></span>
              <span className="mut s12">{showCal ? t(bi('लपवा', 'Hide')) : t(bi('दाखवा', 'Show'))}</span>
              {showCal ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {showCal && (
              <MonthCalendar month={p.month} last={p.to} today={p.to} label={t(bi('प्रक्रियेचे कॅलेंडर', 'Processing calendar'))} selected={period === 'day' ? sel : undefined}
                tones={Object.fromEntries(p.days.map((d) => [d.date, TONE[d.rm]]))} onSelect={(d) => { setSel(d); setPeriod('day') }} legend={legend} />
            )}
          </div>
        </div>
      )}

      <div className="pad" style={{ marginTop: 14 }}>
        <CropChips label={t(bi('पीक निवडा', 'Pick a crop'))} value={filter} onChange={setFilter}
          items={[{ key: 'all' as Filter, label: t(bi('एकूण', 'Overall')) }, ...cropKeys.map((c) => ({ key: c as Filter, label: t(CROPS[c].name), icon: CROPS[c].icon, color: CROPS[c].color }))]} />
      </div>

      <div className="pad col gap10" style={{ marginTop: 16 }}>
        <SectionHead icon={<Sprout size={20} />} title={t(bi('पीकनिहाय', 'Commodity-wise'))}
          sub={filter === 'all' ? t(bi('प्रत्येक पिकाचा साठा आणि प्रक्रिया', 'Stock and processing for each crop')) : t(bi(`फक्त ${CROPS[filter].name.mr}`, `${CROPS[filter].name.en} only`))} />
        {period === 'day' && day?.rm === 'idle' && <Note kind="warn" icon={<PackageOpen size={18} />}>{t(bi('या दिवशी RM होता, पण प्रक्रिया झाली नाही.', 'RM was there, but nothing was processed this day.'))}</Note>}
        {period === 'day' && day?.rm === 'none' && <Note kind="alert" icon={<CircleSlash size={18} />}>{t(bi('या दिवशी RM उपलब्ध नव्हता.', 'No RM was available this day.'))}</Note>}
        {period === 'day' && day?.rm === 'weather' && <div className="note weather-note"><CloudRain size={18} /><span>{t(bi('पाऊस / ढगाळ हवामानामुळे या दिवशी प्रक्रिया बंद होती.', 'Processing was off this day because of rain or cloudy weather.'))}</span></div>}
        {period === 'day' && day?.rm === 'processed' && shown.length === 0 && <div className="empty">{t(bi('या दिवशी या पिकाची प्रक्रिया झाली नाही.', 'This crop was not processed on this day.'))}</div>}
        {shown.map((c) => (
          <StockCard key={c.crop} accent={{ color: CROPS[c.crop].color, tint: CROPS[c.crop].tint }} icon={CROPS[c.crop].icon} name={t(CROPS[c.crop].name)} chip={period === 'day' ? t(bi('प्रक्रिया झाली', 'Processed')) : undefined}
            main={<>{c.rmProcessedKg.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}<small className="unit">{kgU}</small></>} mainLabel={t(bi('RM प्रक्रिया', 'RM processed'))}
            tiles={[
              { label: t(bi('आधीचा साठा', 'Opening stock')), value: kg(c.openingKg), unit: kgU, icon: 'r2c9' },
              { label: t(bi('RM आवक', 'RM inward')), value: kg(c.inwardKg), unit: kgU, icon: 'r4c8' },
              { label: t(bi('SFG रवानगी', 'SFG dispatch')), value: kg(c.sfgDispatchKg), unit: kgU, icon: 'r2c7' },
              { label: t(bi('शेवटचा साठा', 'Closing stock')), value: kg(c.closingKg), unit: kgU, icon: 'r2c6' },
            ]}
            wastage={{ label: t(bi('वाया', 'Wastage')), pct: c.wastagePct, kg: c.rmInKg - c.rmProcessedKg, limit: p.wastageLimitPct, unit: kgU, limitLabel: t(bi('मर्यादा', 'Limit')) }} />
        ))}
      </div>

      {filter === 'all' && crops.length > 0 && (
        <div className="pad col gap10" style={{ marginTop: 22 }}>
          <SectionHead icon={<ChartColumn size={20} />} title={t(bi('एकूण', 'Overall'))} sub={t(bi('सर्व पिकांचे एकत्रित आकडे', 'All crops added together'))} />
          <div className="overall-grid">
            {([
              [bi('आधीचा साठा', 'Opening stock'), all.opening, 'r2c9', ''],
              [bi('RM आवक', 'RM inward'), all.inward, 'r4c8', ''],
              [bi('RM प्रक्रिया', 'RM processed'), all.processed, 'r2c3', 'main'],
              [bi('SFG रवानगी', 'SFG dispatch'), all.sfg, 'r2c7', ''],
              [bi('शेवटचा साठा', 'Closing stock'), all.closing, 'r2c6', ''],
            ] as const).map(([label, v, icon, cls]) => (
              <div key={label.en} className={`stock-tile ${cls}`}>
                <BrandIcon name={icon} size={64} className="bg-icon" />
                <span>{t(label)}</span><b className="num">{kg(v)}<small>{kgU}</small></b>
                {cls === 'main' && crops.length > 1 && (
                  <>
                    <span className="crop-split" aria-hidden="true">{crops.map((c) => <i key={c.crop} style={{ width: `${(c.rmProcessedKg / all.processed) * 100}%`, background: CROPS[c.crop].color }} />)}</span>
                    <span className="crop-split-legend">{crops.map((c) => <span key={c.crop}><i style={{ background: CROPS[c.crop].color }} />{t(CROPS[c.crop].name)} {kg(c.rmProcessedKg)}</span>)}</span>
                  </>
                )}
              </div>
            ))}
            <div className={`stock-tile waste-tile ${all.wastePct > p.wastageLimitPct ? 'over' : ''}`}>
              <span>{t(bi('एकूण वाया', 'Total wastage'))}</span>
              <b className="num" style={{ color: all.wastePct > p.wastageLimitPct ? 'var(--color-alert)' : undefined }}>{all.wastePct.toFixed(1)}%<small>({kg(all.wasteKg)} {kgU})</small></b>
              <div className="waste-bar" style={{ background: '#fff' }}><i className={all.wastePct > p.wastageLimitPct ? 'over' : ''} style={{ width: `${Math.min(100, (all.wastePct / (p.wastageLimitPct * 1.6)) * 100)}%` }} /><em style={{ left: `${100 / 1.6}%` }} /></div>
              <span style={{ fontSize: 10.5, marginTop: 3 }}>{t(bi('मर्यादा', 'Limit'))} {p.wastageLimitPct.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
