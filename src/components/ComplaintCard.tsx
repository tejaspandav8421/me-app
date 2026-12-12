import { Link } from 'react-router'
import { ArrowRight, ChevronRight, Truck, UserRound, Wrench } from 'lucide-react'
import { Steps12, bi, shortDate, usePrefs } from '@s4s/ui'
import type { MaintenanceTicket, Ticket } from '@/api'
import { ticketTitle } from '@/lib/crops'

const M_STAGE = [bi('नोंदवली', 'Raised'), bi('तंत्रज्ञ नेमला', 'Technician assigned'), bi('तंत्रज्ञ येत आहेत', 'On the way'), bi('दुरुस्त', 'Fixed')]
const C_STAGE = [bi('नोंदवली', 'Raised'), bi('S4S पाहत आहे', 'Being looked into'), bi('सोडवली', 'Resolved')]
export const stageWord = (tk: Ticket) => (tk.kind === 'maintenance' ? M_STAGE : C_STAGE)[tk.stage - 1]

/** Help hub: the open complaint or maintenance issue, with its progress. Opens it in place on Track a complaint. */
export function ComplaintCard({ ticket }: { ticket: Ticket }) {
  const { t, lang } = usePrefs()
  const total = ticket.kind === 'maintenance' ? 4 : 3
  return (
    <Link to={`/help/complaints?open=${ticket.id}`} className="cta-card track" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
      <span className="row gap10">
        <span className="cta-icon" style={{ background: '#fff' }}>{ticket.kind === 'maintenance' ? <Truck size={22} /> : <UserRound size={22} />}</span>
        <span className="grow" style={{ minWidth: 0 }}><b className="s15" style={{ display: 'block' }}>{ticket.kind === 'maintenance' ? t(bi('देखभाल समस्या ट्रॅक करा', 'Track maintenance issue')) : t(bi('तक्रार ट्रॅक करा', 'Track complaint'))}</b><span className="mut s12">{ticket.id} · {ticketTitle(ticket, lang)}</span></span>
        <span className="btn btn-pri xs">{t(bi('पाहा', 'View'))}<ChevronRight size={16} /></span>
      </span>
      <span style={{ display: 'block' }}>
        <span className="row between s12 m"><span>{t(stageWord(ticket))}</span><span>{ticket.stage}/{total}</span></span>
        <Steps12 done={ticket.stage - 1} total={total} />
      </span>
    </Link>
  )
}

/**
 * Home: the right half of the [My team | Maintenance] pair.
 * "Maintenance issue" until she has an open one; then "Track" takes the same place and size.
 */
export function ComplaintTile({ ticket }: { ticket: MaintenanceTicket | null }) {
  const { t, lang } = usePrefs()
  if (!ticket) {
    return (
      <Link to="/help/maintenance" className="duo-card raise">
        <span className="top"><span className="icon-dot" style={{ background: 'var(--color-warn-mark)' }}><Wrench size={20} /></span></span>
        <span className="eyebrow">{t(bi('मशीनमध्ये बिघाड?', 'Machine trouble?'))}</span>
        <b className="title">{t(bi('देखभाल समस्या', 'Maintenance issue'))}</b>
        <span className="sub">{t(bi('कटर, FBD किंवा SCD ची समस्या कळवा', 'Report a Cutter, FBD or SCD problem'))}</span>
        <span className="go">{t(bi('कळवा', 'Report'))}<ArrowRight size={16} /></span>
      </Link>
    )
  }
  const tech = ticket.technician?.name
  return (
    <Link to={`/help/complaints?open=${ticket.id}`} className="duo-card track">
      <span className="top">
        <span className="icon-dot" style={{ background: '#fff' }}><Truck size={20} /></span>
        <span className="s12 b">{ticket.stage}/4</span>
      </span>
      <span className="eyebrow">{t(bi('देखभाल समस्या', 'Maintenance issue'))}</span>
      <b className="title">{t(stageWord(ticket))}</b>
      <span className="sub" style={{ marginTop: -4 }}>{ticket.id} · {ticketTitle(ticket, lang)}</span>
      <Steps12 done={ticket.stage - 1} total={4} />
      {tech && ticket.visit && ticket.stage < 4 && <span className="sub">{t(bi(`${tech.mr.split(' ')[0]} · ${shortDate(ticket.visit.date, 'mr')}, ${ticket.visit.slot.mr}`, `${tech.en.split(' ')[0]} · ${shortDate(ticket.visit.date, 'en')}, ${ticket.visit.slot.en}`))}</span>}
      <span className="go">{t(bi('ट्रॅक करा', 'Track'))}<ArrowRight size={16} /></span>
    </Link>
  )
}
