import { Check, CircleX, Phone, Search, UserRound, Wrench } from 'lucide-react'
import { BrandIcon, Button, Chip, RepairJourney, bi, shortDate, tel, usePrefs, weekday } from '@s4s/ui'
import type { MaintenanceTicket, PersonComplaint, Ticket } from '@/api'
import { COMPLAINT_NAME, ISSUE_NAME, MACHINES, clockOf, machineOf } from '@/lib/crops'

const time = (iso: string, lang: 'mr' | 'en') => `${shortDate(iso, lang)} · ${clockOf(iso, lang)}`

/** V3 (HP-3): what opens in place when she taps a complaint in Track a complaint. */
export function TicketDetail({ tk, onFeedback }: { tk: Ticket; onFeedback: (v: 'fixed' | 'problem') => void }) {
  return tk.kind === 'maintenance' ? <MaintenanceDetail tk={tk} onFeedback={onFeedback} /> : <ComplaintDetail tk={tk} onFeedback={onFeedback} />
}

function MaintenanceDetail({ tk, onFeedback }: { tk: MaintenanceTicket; onFeedback: (v: 'fixed' | 'problem') => void }) {
  const { t, lang } = usePrefs()
  const first = (n?: { mr: string; en: string }) => (n ? bi(n.mr.split(' ')[0], n.en.split(' ')[0]) : null)
  const tech = first(tk.technician?.name)
  const steps = [
    { title: t(bi('समस्या नोंदवली', 'Issue raised')), sub: time(tk.createdAt, lang), icon: <Check size={20} /> },
    { title: t(tech ? bi(`तंत्रज्ञ नेमला · ${tech.mr}`, `Technician assigned · ${tech.en}`) : bi('तंत्रज्ञ नेमला', 'Technician assigned')), sub: t(bi('S4S सेवा टीम', 'S4S service team')), icon: <Check size={20} /> },
    { title: t(tech ? bi(`${tech.mr} येत आहेत`, `${tech.en} is on the way`) : bi('तंत्रज्ञ येत आहेत', 'Technician on the way')), sub: tk.visit ? `${weekday(tk.visit.date, lang)}, ${shortDate(tk.visit.date, lang)} · ${t(tk.visit.slot)}` : '—', icon: <BrandIcon name="r4c8" size={32} /> },
    { title: t(bi('दुरुस्त', 'Fixed')), sub: '—', icon: <Wrench size={20} /> },
  ]
  return (
    <div className="tk-detail">
      <div className="row gap6 wrap">
        {tk.urgency === 'stopped' && <Chip kind="alert" mini icon={<CircleX size={13} />}>{t(bi('काम बंद', 'Work stopped'))}</Chip>}
        {tk.issues.map((p) => <Chip key={p} kind="plain" mini icon={false}>{t(MACHINES[machineOf(p)].name)} · {t(ISSUE_NAME[p])}</Chip>)}
      </div>
      {tk.details && <div className="s13 m" style={{ marginTop: 8 }}>“{tk.details}”</div>}
      <div style={{ marginTop: 10 }}><RepairJourney steps={steps} stage={tk.stage} /></div>
      {tk.technician && (
        <div className="tile row" style={{ gap: 12, borderRadius: 20, padding: '10px 10px 10px 12px', marginTop: 8 }}>
          <span className="face" style={{ width: 44, height: 44, background: 'var(--color-grey)' }}>{tk.technician.initials}</span>
          <div style={{ flex: 1 }}><b className="s15">{t(tk.technician.name)}</b><div className="s12 m">{t(bi('तंत्रज्ञ · S4S सेवा टीम', 'Technician · S4S service team'))}</div></div>
          <a href={tel(tk.technician.phone)} className="call-btn dark" aria-label={t(bi('तंत्रज्ञांना फोन करा', 'Call the technician'))}><Phone size={18} /></a>
        </div>
      )}
      {tk.stage === 4 && (
        <div style={{ marginTop: 10 }}>
          {tk.feedback ? (
            <Chip style={{ height: 34 }}>{tk.feedback === 'fixed' ? t(bi('तुम्ही सांगितले: ठीक आहे', 'You said: fixed')) : t(bi('तंत्रज्ञ पुन्हा येतील', 'The technician will come again'))}</Chip>
          ) : (
            <>
              <b className="s15">{t(bi('आता नीट चालू आहे का?', 'Is it working now?'))}</b>
              <div className="lbl">{t(bi('तुमच्या उत्तरामुळे S4S ला दुरुस्ती तपासता येते.', 'Your answer helps S4S check the repair.'))}</div>
              <div className="row" style={{ gap: 8, marginTop: 10 }}>
                <Button kind="ok" style={{ flex: 1, fontSize: 15 }} onClick={() => onFeedback('fixed')}><Check size={20} strokeWidth={3} />{t(bi('हो, ठीक आहे', 'Yes, fixed'))}</Button>
                <Button kind="sec" style={{ flex: 1, fontSize: 15 }} onClick={() => onFeedback('problem')}>{t(bi('अजून समस्या', 'Still a problem'))}</Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function ComplaintDetail({ tk, onFeedback }: { tk: PersonComplaint; onFeedback: (v: 'fixed' | 'problem') => void }) {
  const { t, lang } = usePrefs()
  const steps = [
    { title: t(bi('तक्रार नोंदवली', 'Complaint raised')), sub: time(tk.createdAt, lang), icon: <Check size={20} /> },
    { title: t(bi('S4S ऑफिस पाहत आहे', 'S4S office is looking into it')), sub: t(bi('2 कामकाजाच्या दिवसांत', 'Within 2 working days')), icon: <Search size={20} /> },
    { title: t(bi('सोडवली', 'Resolved')), sub: tk.resolution ? t(tk.resolution) : '—', icon: <Check size={20} /> },
  ]
  return (
    <div className="tk-detail">
      <div className="row gap6 wrap">
        <Chip kind="plain" mini icon={<UserRound size={13} />}>{tk.about.roleCode} · {t(tk.about.name)}</Chip>
        <Chip kind="plain" mini icon={false}>{t(COMPLAINT_NAME[tk.type])}</Chip>
      </div>
      {tk.text && <div className="s13 m" style={{ marginTop: 8 }}>“{tk.text}”</div>}
      {tk.media.voiceSeconds > 0 && <div className="mut s12" style={{ marginTop: 4 }}>{t(bi(`आवाज नोंद · 0:${String(tk.media.voiceSeconds).padStart(2, '0')}`, `Voice note · 0:${String(tk.media.voiceSeconds).padStart(2, '0')}`))}</div>}
      <div style={{ marginTop: 10 }}><RepairJourney steps={steps} stage={tk.stage} /></div>
      {tk.stage === 2 && !(tk as { feedback?: string }).feedback && (
        <div className="tile" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 16 }}>
          <b className="s13">{t(bi('ही समस्या सुटली का?', 'Is this issue solved?'))}</b>
          <div className="row gap8" style={{ marginTop: 8 }}>
            <Button size="sm" onClick={() => onFeedback('fixed')}>{t(bi('हो, सुटली', 'Yes, solved'))}</Button>
            <Button size="sm" kind="ghost" onClick={() => onFeedback('problem')}>{t(bi('नाही, अजून समस्या आहे', 'No, still a problem'))}</Button>
          </div>
        </div>
      )}
    </div>
  )
}
