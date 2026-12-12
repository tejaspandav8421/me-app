import { Link } from 'react-router'
import { Headset, ListChecks, MessageSquareWarning, Phone, TriangleAlert, Users, Wrench } from 'lucide-react'
import { TitleBand, bi, tel, useData, usePrefs } from '@s4s/ui'
import { api } from '@/api'
import { ComplaintCard } from '@/components/ComplaintCard'
import { HerDock } from '@/components/HerDock'
import { PersonFace } from '@/components/PersonFace'

const fmtPhone = (p: string) => (p.startsWith('1800') ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}` : `${p.slice(0, 5)} ${p.slice(5)}`)

/**
 * मदत · Help (V3): Maintenance issue (was "Raise complaint") · Raise a complaint (about FE / FC / CM, new) ·
 * Track a complaint (opens in place) · My team, then the free helpline and the S4S official numbers.
 */
export function Help() {
  const { t } = usePrefs()
  const { data } = useData(async () => {
    const [info, tickets, team] = await Promise.all([api.help.info(), api.help.tickets(), api.team()])
    return { info, tickets, team }
  }, [])
  const open = data?.tickets.filter((x) => (x.kind === 'maintenance' ? x.stage < 4 : x.stage < 3)) ?? []

  return (
    <main className="screen">
      <TitleBand title={bi('मदत', 'Help')} sub={bi('देखभाल, तक्रार, ट्रॅकिंग आणि तुमची टीम', 'Maintenance, complaints, tracking and your team')} />

      <div className="pad help-options four" style={{ marginTop: 18 }}>
        <Link to="/help/maintenance" className="help-option pri">
          <span className="cta-icon"><Wrench size={20} /></span>
          <b>{t(bi('देखभाल समस्या', 'Maintenance issue'))}</b>
          <small>{t(bi('कटर, FBD, SCD', 'Cutter, FBD, SCD'))}</small>
        </Link>
        <Link to="/help/complaint" className="help-option">
          <span className="cta-icon"><MessageSquareWarning size={20} /></span>
          <b>{t(bi('तक्रार करा', 'Raise a complaint'))}</b>
          <small>{t(bi('FE, FC किंवा CM बद्दल', 'About FE, FC or CM'))}</small>
        </Link>
        <Link to={open.length === 1 ? `/help/complaints?open=${open[0].id}` : '/help/complaints'} className="help-option">
          {open.length > 0 && <span className="count">{open.length}</span>}
          <span className="cta-icon"><ListChecks size={20} /></span>
          <b>{t(bi('तक्रार ट्रॅक करा', 'Track a complaint'))}</b>
          <small>{open.length ? t(bi(`${open.length} सुरू आहे`, `${open.length} in progress`)) : t(bi('सर्व तक्रारी', 'All complaints'))}</small>
        </Link>
        <Link to="/team" className="help-option">
          <span className="cta-icon"><Users size={20} /></span>
          <b>{t(bi('माझी टीम', 'My team'))}</b>
          <small>{t(bi('FE, FC, CM', 'FE, FC, CM'))}</small>
        </Link>
      </div>

      {open.length > 0 && <div className="pad" style={{ marginTop: 12 }}><ComplaintCard ticket={open[0]} /></div>}

      <div className="pad" style={{ marginTop: 14 }}>
        <div className="row dark" style={{ gap: 10, minHeight: 58, padding: '7px 7px 7px 16px', borderRadius: 29 }}>
          <Headset size={20} style={{ color: 'var(--color-lime)' }} />
          <div style={{ flex: 1 }}>
            <b className="s14">{t(bi('हेल्पलाइन · मोफत', 'Helpline · free'))}</b>
            <div style={{ fontSize: 12, opacity: 0.85 }}>{data ? `${fmtPhone(data.info.helplinePhone)} · ${t(data.info.hours).split(' · ')[0]}` : ' '}</div>
          </div>
          {data && <a href={tel(data.info.helplinePhone)} className="btn btn-light" style={{ height: 44, padding: '0 16px', fontSize: 15 }}><Phone size={18} />{t(bi('फोन', 'Call'))}</a>}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 16 }}>
        <div className="section-title"><b>{t(bi('S4S अधिकृत नंबर', 'S4S official numbers'))}</b><span className="mut s12">{t(bi('फक्त याच नंबरवर विश्वास ठेवा', 'Trust only these numbers'))}</span></div>
        <div className="card mt8" style={{ padding: '2px 14px' }}>
          {data?.team.people.map((p) => (
            <div key={p.id} className="official">
              <PersonFace p={p} size={40} />
              <div><b>{t(p.name)}</b><span>{t(p.role)}</span><span className="num">+91 {fmtPhone(p.phone)}</span></div>
              <a href={tel(p.phone)} className="call-btn" aria-label={`${t(bi('फोन करा', 'Call'))} ${t(p.name)}`}><Phone size={18} /></a>
            </div>
          ))}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 12 }}>
        <div className="note alert" style={{ fontSize: 12 }} role="note"><TriangleAlert size={16} /><span>{t(bi('धूर, आग किंवा विजेचा धक्का? मुख्य स्विच बंद करा, 112 ला फोन करा.', 'Smoke, fire or electric shock? Switch off the main switch and call 112.'))}</span></div>
      </div>
      <HerDock />
    </main>
  )
}
