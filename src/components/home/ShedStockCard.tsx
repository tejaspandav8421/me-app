import { useState } from 'react'
import { CalendarDays, Check, ChevronRight, Minus, Plus, Sunrise, Sunset, Truck, Warehouse } from 'lucide-react'
import { BrandIcon, Button, ListenButton, Sheet, bi, kg, shortDate, usePrefs, weekdayShort } from '@s4s/ui'
import { api, type CropKey, type RmWhen, type ShedStock } from '@/api'
import { CROPS, cropVars } from '@/lib/crops'
import { CardHead } from './CardHead'

const WHEN: { key: RmWhen; label: { mr: string; en: string }; icon: typeof Sunset }[] = [
  { key: 'today_evening', label: bi('आज संध्याकाळी', 'Today evening'), icon: Sunset },
  { key: 'tomorrow_morning', label: bi('उद्या सकाळी', 'Tomorrow morning'), icon: Sunrise },
  { key: 'in_2_days', label: bi('2 दिवसांत', 'In 2 days'), icon: CalendarDays },
]
const daysLeft = (kgNow: number, use: number) => (use ? kgNow / use : 99)
const MAX_SHOWN = 20

/**
 * V4: the order "container" — one crate per `crateKg`, added as she adds kilos (a part-filled crate for the rest),
 * so she sees how much is coming before she sends it.
 */
function CrateBay({ kg: q, crateKg, crop }: { kg: number; crateKg: number; crop: CropKey }) {
  const { t } = usePrefs()
  const full = Math.floor(q / crateKg)
  const part = q - full * crateKg
  const n = full + (part > 0 ? 1 : 0)
  const shown = Math.min(n, MAX_SHOWN)
  const label = bi(`${full} क्रेट${part ? ` + ${part} किलो` : ''} · एका क्रेटमध्ये ${crateKg} किलो`, `${full} crate${full === 1 ? '' : 's'}${part ? ` + ${part} kg` : ''} · ${crateKg} kg a crate`)
  return (
    <div className="crate-bay" style={cropVars(crop)} role="img" aria-label={t(label)}>
      <div className="bay">
        {Array.from({ length: shown }, (_, i) => {
          const isPart = i === full && part > 0
          return (
            <span key={i} className={`crate ${isPart ? 'part' : ''}`} style={isPart ? { ['--fill' as string]: `${(part / crateKg) * 100}%` } : undefined}>
              <svg viewBox="0 0 40 30" aria-hidden="true"><rect x="2" y="3" width="36" height="25" rx="4" /><path d="M2 12h36M2 20h36M15 7h10" /></svg>
            </span>
          )
        })}
        {n > MAX_SHOWN && <span className="crate more">+{n - MAX_SHOWN}</span>}
        {n === 0 && <span className="bay-empty">{t(bi('किलो वाढवा', 'Add kilos'))}</span>}
      </div>
      <div className="bay-cap"><b className="num">{q} {t(bi('किलो', 'kg'))}</b><span>{t(label)}</span></div>
    </div>
  )
}

/**
 * H-4: closing stock in her shed (raw RM per crop, dry SFG) and, once a crop is below its threshold,
 * the Order raw material (RM request) button. The request goes to her FE.
 */
export function ShedStockCard({ s, onChange }: { s: ShedStock; onChange: (s: ShedStock) => void }) {
  const { t, lang, toast } = usePrefs()
  const low = (s.raw || []).filter((r) => r.kg < r.thresholdKg)
  const [open, setOpen] = useState(false)
  const [crop, setCrop] = useState<CropKey>(low[0]?.crop ?? s.raw?.[0]?.crop ?? 'onion')
  const rc = (s.raw || []).find((r) => r.crop === crop) ?? s.raw?.[0]
  const presets = s.presetsKg?.length ? s.presetsKg : [100, 200, 300]
  const suggest = (use: number) => presets.reduce((best, p) => (Math.abs(p - use * 2) < Math.abs(best - use * 2) ? p : best), presets[0])
  const [qty, setQty] = useState(() => suggest(rc?.dailyUseKg ?? 40))
  const [when, setWhen] = useState<RmWhen>('tomorrow_morning')
  const [sending, setSending] = useState(false)
  if (!s.raw?.length || !s.sfg) return null
  const kgU = t(bi('किलो', 'kg'))
  const pickCrop = (c: CropKey) => { setCrop(c); setQty(suggest(s.raw.find((r) => r.crop === c)?.dailyUseKg ?? 40)) }
  const send = async () => {
    setSending(true)
    try {
      const req = await api.home.requestRm({ crop, kg: qty, when })
      onChange({ ...s, pendingRequest: req })
      toast(t(bi(`RM विनंती ${s.fe.name.mr} यांना पाठवली`, `RM request sent to ${s.fe.name.en}`)))
      setOpen(false)
    } finally { setSending(false) }
  }
  const say = bi(
    s.raw.map((r) => `${CROPS[r.crop].name.mr} ${r.kg} किलो`).join(', ') + `. सुके SFG ${s.sfg.kg} किलो.` + (low.length ? ' कच्चा माल कमी आहे, मागवा.' : ''),
    s.raw.map((r) => `${CROPS[r.crop].name.en} ${r.kg} kilos`).join(', ') + `. Dry SFG ${s.sfg.kg} kilos.` + (low.length ? ' Raw material is low, order more.' : ''),
  )
  const p = s.pendingRequest

  return (
    <section className="home-card shed" aria-label={t(bi('शेड साठा', 'Shed stock'))}>
      <CardHead icon={<Warehouse size={18} />} title={t(bi('माझा शेड साठा आणि ऑर्डर', 'My shed stock & order'))} right={<ListenButton compact text={say} />} />
      <div className="shed-grid">
        {s.raw.map((r) => {
          const isLow = r.kg < r.thresholdKg
          const left = daysLeft(r.kg, r.dailyUseKg)
          return (
            <div key={r.crop} className={`shed-tile ${isLow ? 'low' : ''}`} style={cropVars(r.crop)}>
              <span className="st-lab">{t(bi(`कच्चा ${CROPS[r.crop].name.mr}`, `Raw ${CROPS[r.crop].name.en.toLowerCase()}`))}</span>
              <div className="row gap8" style={{ alignItems: 'center' }}><BrandIcon name={CROPS[r.crop].icon} size={30} /><b className="num st-kg">{kg(r.kg)}</b><small className="mut">{kgU}</small></div>
              <span className="st-bar"><i style={{ width: `${Math.min(100, (r.kg / r.capacityKg) * 100)}%` }} /><em style={{ left: `${(r.thresholdKg / r.capacityKg) * 100}%` }} /></span>
              <span className={`st-chip ${isLow ? 'low' : ''}`}>{isLow ? t(bi(left < 1 ? 'कमी · आजच संपेल' : `कमी · ${Math.floor(left)} दिवस पुरेल`, left < 1 ? 'Low · < 1 day left' : `Low · ${Math.floor(left)} day left`)) : t(bi(`सुमारे ${Math.round(left * 10) / 10} दिवस`, `About ${Math.round(left * 10) / 10} days`))}</span>
            </div>
          )
        })}
      </div>
      <div className="shed-sfg">
        <BrandIcon name="r2c6" size={34} />
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="st-lab" style={{ color: 'var(--color-green-text)', display: 'block' }}>{t(bi(`सुके SFG · ${s.sfg.bags} बॅग`, `Dry SFG · ${s.sfg.bags} bags`))}</span>
          <span style={{ whiteSpace: 'nowrap' }}><b className="num" style={{ fontSize: 22 }}>{kg(s.sfg.kg)}</b> <small className="mut" style={{ fontSize: 12 }}>{kgU}</small></span>
        </span>
        {s.sfg.nextPickup && <span className="sfg-pickup"><Truck size={15} /><span>{t(bi('पिकअप', 'Pickup'))}<b>{weekdayShort(s.sfg.nextPickup, lang)} {shortDate(s.sfg.nextPickup, lang)}</b></span></span>}
      </div>
      {p ? (
        <div className="rm-sent">
          <span className="rm-check"><Check size={18} strokeWidth={3} /></span>
          <span className="grow"><b className="s14" style={{ display: 'block' }}>{t(bi('RM विनंती पाठवली', 'RM request sent'))} · {p.id}</b>
            <span className="s12 m">{kg(p.kg)} {kgU} {t(CROPS[p.crop].name)} · {t(WHEN.find((w) => w.key === p.when)!.label)} · {t(p.to.name)}</span></span>
          <span className="chip chip-wait mini">{t(bi('पाठवली', 'Sent'))}</span>
        </div>
      ) : low.length > 0 ? (
        <button type="button" className="rm-btn" onClick={() => setOpen(true)}>
          <Truck size={22} />
          <span className="grow"><span style={{ display: 'block' }}>{t(bi('कच्चा माल मागवा', 'Order raw material'))}</span><small style={{ display: 'block', fontSize: 11.5, fontWeight: 500, opacity: 0.85 }}>{t(bi(`विनंती ${s.fe.name.mr.split(' ')[0]} (FE) यांना जाते`, `Goes to ${s.fe.name.en.split(' ')[0]} (FE)`))}</small></span>
          <span className="go"><ChevronRight size={20} /></span>
        </button>
      ) : null}

      <Sheet open={open} onClose={() => setOpen(false)} label={t(bi('कच्चा माल मागवा', 'Order raw material'))}>
        <div className="row gap8"><Truck size={20} /><b className="s16">{t(bi('कच्चा माल मागवा', 'Order raw material'))}</b></div>
        <div className="rm-step">{t(bi('1. पीक निवडा', '1. Pick crop'))}</div>
        <div className="rm-crops" role="radiogroup">
          {s.raw.map((r) => (
            <button key={r.crop} type="button" role="radio" aria-checked={crop === r.crop} className="rm-crop" style={cropVars(r.crop)} onClick={() => pickCrop(r.crop)}>
              <BrandIcon name={CROPS[r.crop].icon} size={30} />
              <span className="grow"><b>{t(CROPS[r.crop].name)}</b><small>{t(bi(`${kg(r.kg)} किलो शिल्लक`, `${kg(r.kg)} kg left`))}</small></span>
            </button>
          ))}
        </div>
        <div className="rm-step row between"><span>{t(bi('2. किती किलो?', '2. How much?'))}</span><span className="chip chip-ok mini">{t(bi(`≈ ${Math.round((qty / rc.dailyUseKg) * 10) / 10} दिवसांचे काम`, `≈ ${Math.round((qty / rc.dailyUseKg) * 10) / 10} days of work`))}</span></div>
        <div className="rm-qty">
          <button type="button" className="ib" aria-label={t(bi('कमी', 'Less'))} onClick={() => setQty(Math.max(10, qty - 10))}><Minus size={20} /></button>
          <b className="num">{qty}<small> {kgU}</small></b>
          <button type="button" className="ib pri" aria-label={t(bi('जास्त', 'More'))} onClick={() => setQty(qty + 10)}><Plus size={20} /></button>
        </div>
        <div className="rm-presets">{s.presetsKg.map((v) => <button key={v} type="button" aria-pressed={qty === v} onClick={() => setQty(v)}>{v} {kgU}</button>)}</div>
        <CrateBay kg={qty} crateKg={s.crateKg} crop={crop} />
        <div className="rm-step">{t(bi('3. कधी हवे?', '3. When needed?'))}</div>
        <div className="rm-when" role="radiogroup">
          {WHEN.map((w) => <button key={w.key} type="button" role="radio" aria-checked={when === w.key} onClick={() => setWhen(w.key)}><w.icon size={22} />{t(w.label)}</button>)}
        </div>
        <Button full style={{ height: 54, marginTop: 14 }} disabled={sending} onClick={() => void send()}>
          <Truck size={20} />{sending ? t(bi('पाठवत आहे…', 'Sending…')) : t(bi(`${s.fe.name.mr} (FE) यांना पाठवा`, `Send to ${s.fe.name.en} (FE)`))}
        </Button>
        <div className="lbl center" style={{ marginTop: 6 }}>{lang === 'mr' ? 'तुमचे FE माल पोहोचवतील आणि वेळ कळवतील.' : 'Your FE arranges the delivery and confirms the time.'}</div>
      </Sheet>
    </section>
  )
}
