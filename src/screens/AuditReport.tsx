import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { CalendarDays, ClipboardCheck, Lightbulb, MapPin, ShieldCheck, UserRound, Warehouse } from 'lucide-react'
import { BackButton, Chip, MonthStrip, Sheet, Splash, TitleBand, bi, longDate, monthLong, useData, usePrefs, yearNum, type Bi } from '@s4s/ui'
import { api, type AuditPhoto, type AuditRating, type AuditSection } from '@/api'
import { HerDock } from '@/components/HerDock'

export const RATING: Record<AuditRating, { kind: 'ok' | 'att' | 'alert'; label: Bi }> = {
  good: { kind: 'ok', label: bi('चांगले', 'Good') }, fair: { kind: 'att', label: bi('ठीक', 'Fair') }, poor: { kind: 'alert', label: bi('कमकुवत', 'Poor') },
}

/**
 * One month's work-place audit (V4: /loan/audits/:month; V3's L-3 report). The month strip switches between the monthly reports.
 * Header (group leader, auditor, geography, date, GPS), work area, machinery health, hygiene, storage sub-zones —
 * each with its rating, photos and the suggestion — and all suggestions together at the end.
 */
export function AuditReport() {
  const { month = '' } = useParams()
  const navigate = useNavigate()
  const { t, lang } = usePrefs()
  const { data: list } = useData(() => api.audits(), [])
  const { data: a } = useData(() => api.audit(month), [month])
  const [photo, setPhoto] = useState<AuditPhoto | null>(null)
  if (!a || !list) return <Splash />
  const Rating = ({ r }: { r: AuditRating }) => <Chip kind={RATING[r].kind} mini>{t(RATING[r].label)}</Chip>
  const Photos = ({ photos }: { photos: AuditPhoto[] }) => (photos.length ? (
    <div className="audit-photos">{photos.map((p, i) => <button key={i} type="button" onClick={() => setPhoto(p)} aria-label={t(p.caption)}><img src={p.url} alt="" /><span>{t(p.caption)}</span></button>)}</div>
  ) : null)
  const Suggestion = ({ s }: { s?: Bi }) => (s ? <div className="audit-tip"><Lightbulb size={16} /><span><b>{t(bi('सूचना:', 'Suggestion:'))}</b> {t(s)}</span></div> : null)
  const Block = ({ sec, extra }: { sec: AuditSection; extra?: string }) => (
    <div className="audit-sub">
      <div className="row between"><b className="s14">{t(sec.title)}</b><Rating r={sec.rating} /></div>
      {extra && <div className="mut s12" style={{ marginTop: 2 }}>{extra}</div>}
      {sec.note && <div className="s13" style={{ marginTop: 6 }}>{t(sec.note)}</div>}
      <Photos photos={sec.photos} />
      <Suggestion s={sec.suggestion} />
    </div>
  )
  const tips = [a.workArea, ...a.machinery, a.hygiene, ...a.zones].filter((x) => x.suggestion)
  const months = list.map((x) => x.month).sort()

  return (
    <main className="screen">
      <TitleBand title={bi(`तपासणी · ${monthLong(a.month, 'mr')}`, `Audit · ${monthLong(a.month, 'en')} ${yearNum(a.month)}`)} sub={bi('पायाभूत सुविधा आणि मशीन तपासणी अहवाल', 'Infrastructure & machinery audit report')} left={<BackButton to="/loan/audits" />} />
      <MonthStrip value={a.month} min={months[0]} max={months[months.length - 1]} current={months[months.length - 1]} onPick={(m) => navigate(`/loan/audits/${m}`, { replace: true })} />

      <div className="pad" style={{ marginTop: 12 }}>
        <div className="row between"><b className="s16">{t(bi('माझी कामाची जागा', 'My work place'))}</b><span className="row gap6"><span className="mut s12">{t(bi('एकूण', 'Overall'))}</span><Rating r={a.overall} /></span></div>

        <div className="audit-head">
          <div><span>{t(bi('गट प्रमुख', 'Group leader'))}</span><b>{t(a.groupLeader)}</b></div>
          <div><span>{t(bi('तपासणी करणारे', 'Auditor'))}</span><b className="row gap4"><UserRound size={14} />{t(a.auditor.name)}</b><small>{t(a.auditor.role)}</small></div>
          <div><span>{t(bi('ठिकाण', 'Geography'))}</span><b>{t(a.geography)}</b></div>
          <div><span>{t(bi('तपासणी दिनांक', 'Inspection date'))}</span><b className="row gap4"><CalendarDays size={14} />{longDate(a.inspectedOn, lang)}</b></div>
          <a className="wide" href={`https://maps.google.com/?q=${a.gps.lat},${a.gps.lng}`} target="_blank" rel="noreferrer"><span>{t(bi('तपासलेले GPS ठिकाण', 'Verified GPS location'))}</span><b className="row gap4 g"><MapPin size={14} />{a.gps.lat.toFixed(5)}, {a.gps.lng.toFixed(5)}</b></a>
        </div>

        <section className="audit-sec">
          <div className="audit-title"><Warehouse size={18} /><b className="grow">{t(bi('कामाच्या जागेची तपासणी', 'Work area inspection'))}</b><span className="mut s12">{t(bi('प्रकार', 'Type'))}: {t(a.workArea.areaType)}</span><Rating r={a.workArea.rating} /></div>
          {a.workArea.note && <div className="s13" style={{ marginTop: 6 }}>{t(a.workArea.note)}</div>}
          <Photos photos={a.workArea.photos} />
          <Suggestion s={a.workArea.suggestion} />
        </section>

        <section className="audit-sec">
          <div className="audit-title"><ClipboardCheck size={18} /><b className="grow">{t(bi('मशीन आणि उपकरणांची स्थिती', 'Machinery & equipment health'))}</b></div>
          {a.machinery.map((m) => <Block key={m.key} sec={m} extra={t(bi(`चालू मशीन: ${m.activeUnits ?? 0}`, `Active units: ${m.activeUnits ?? 0}`))} />)}
        </section>

        <section className="audit-sec">
          <div className="audit-title"><ShieldCheck size={18} /><b className="grow">{t(a.hygiene.title)}</b><Rating r={a.hygiene.rating} /></div>
          {a.hygiene.note && <div className={a.hygiene.rating === 'good' ? 'audit-ok' : 's13'} style={a.hygiene.rating === 'good' ? undefined : { marginTop: 6 }}>{t(a.hygiene.note)}</div>}
          <Suggestion s={a.hygiene.suggestion} />
        </section>

        <section className="audit-sec">
          <div className="audit-title"><Warehouse size={18} /><b className="grow">{t(bi('साठवण आणि कामाचे विभाग', 'Storage & operational sub-zones'))}</b></div>
          {a.zones.map((z) => <Block key={z.key} sec={z} />)}
        </section>

        {tips.length > 0 && (
          <section className="audit-sec tips" style={{ marginBottom: 16 }}>
            <div className="audit-title"><Lightbulb size={18} /><b className="grow">{t(bi(`सुधारणा सूचना (${tips.length})`, `Suggestions (${tips.length})`))}</b></div>
            <ol className="tip-list">{tips.map((x) => <li key={x.key}><span className="row between gap8"><b className="s13">{t(x.title)}</b><Rating r={x.rating} /></span><span className="s13">{t(x.suggestion!)}</span></li>)}</ol>
          </section>
        )}
      </div>

      <Sheet open={!!photo} onClose={() => setPhoto(null)} label={photo ? t(photo.caption) : ''}>
        {photo && <><img src={photo.url} alt={t(photo.caption)} style={{ width: '100%', borderRadius: 16 }} /><div className="s14 b" style={{ marginTop: 8 }}>{t(photo.caption)}</div></>}
      </Sheet>
      <HerDock />
    </main>
  )
}
