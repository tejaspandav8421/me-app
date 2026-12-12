import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronDown, Plus, UserRound, Wrench } from 'lucide-react'
import { BackButton, Chip, Steps12, TitleBand, bi, shortDate, useData, usePrefs } from '@s4s/ui'
import { api, type Ticket } from '@/api'
import { HerDock } from '@/components/HerDock'
import { TicketDetail } from '@/components/TicketDetail'
import { ticketTitle } from '@/lib/crops'

type Filter = 'maintenance' | 'complaint'
const done = (tk: Ticket) => (tk.kind === 'maintenance' ? tk.stage >= 4 : tk.stage >= 3)

/**
 * तक्रार ट्रॅक करा · Track a complaint (V3, HP-3): maintenance issues and complaints in one list.
 * Tapping one opens it in place (no separate page). ?open=T-2402 opens and scrolls to one.
 */
export function Complaints() {
  const { t, lang, toast } = usePrefs()
  const [params] = useSearchParams()
  const { data, setData } = useData(() => api.help.tickets(), [])
  const [open, setOpen] = useState<string | null>(params.get('open'))
  const [filter, setFilter] = useState<Filter>('maintenance')
  useEffect(() => {
    const id = params.get('open')
    if (data && id) requestAnimationFrame(() => document.getElementById(`tk-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }, [data, params])

  const feedback = async (id: string, v: 'fixed' | 'problem') => {
    await api.help.feedback(id, v)
    setData((data ?? []).map((x) => (x.id === id ? { ...x, feedback: v, stage: v === 'fixed' ? (x.kind === 'maintenance' ? 4 : 3) : x.stage } : x)))
    toast(v === 'fixed' ? t(bi('धन्यवाद! दुरुस्ती नोंदवली.', 'Thank you! Repair confirmed.')) : t(bi('आम्ही तंत्रज्ञांना पुन्हा पाठवू.', "We'll send the technician again.")))
  }
  const list = (data ?? []).filter((x) => x.kind === filter)

  return (
    <main className="screen">
      <TitleBand title={bi('तक्रार ट्रॅक करा', 'Track a complaint')} sub={bi('कोणतीही तक्रार दाबा, तिथेच उघडेल', 'Tap one to open it right here')} left={<BackButton to="/help" />}
        right={<Link to="/help" className="btn btn-pri xs" style={{ marginTop: 6 }}><Plus size={16} />{t(bi('नवीन', 'New'))}</Link>} />
      <div className="pad row gap8 wrap" style={{ marginTop: 16 }} role="radiogroup" aria-label={t(bi('फिल्टर', 'Filter'))}>
        {([['maintenance', bi('देखभाल', 'Maintenance')], ['complaint', bi('तक्रारी', 'Complaints')]] as const).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={filter === k} aria-pressed={filter === k} className="crop-chip" onClick={() => setFilter(k)}>
            {t(l)}{data && <span className="mut" style={{ marginLeft: 2 }}>{data.filter((x) => x.kind === k).length}</span>}
          </button>
        ))}
      </div>
      <div className="pad col gap8" style={{ marginTop: 12 }}>
        {!data && <div className="skeleton" style={{ height: 160 }} />}
        {data && list.length === 0 && <div className="empty">{t(bi('अजून काही नाही.', 'Nothing here yet.'))}</div>}
        {list.map((tk) => {
          const isOpen = open === tk.id
          const total = tk.kind === 'maintenance' ? 4 : 3
          return (
            <section key={tk.id} id={`tk-${tk.id}`} className={`tk-card ${isOpen ? 'open' : ''}`} style={{ scrollMarginTop: 12 }}>
              <button type="button" className="tk-head" aria-expanded={isOpen} aria-controls={`tkb-${tk.id}`} onClick={() => setOpen(isOpen ? null : tk.id)}>
                <span className={`tk-icon ${tk.kind}`}>{tk.kind === 'maintenance' ? <Wrench size={18} /> : <UserRound size={18} />}</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <b className="s14" style={{ display: 'block' }}>{ticketTitle(tk, lang)}</b>
                  <span className="mut s12">{tk.id} · {shortDate(tk.createdAt, lang)}</span>
                </span>
                {done(tk) ? <Chip mini>{t(tk.kind === 'maintenance' ? bi('दुरुस्त', 'Fixed') : bi('सोडवली', 'Resolved'))}</Chip> : <Chip kind="wait" mini icon={false}>{t(bi('सुरू आहे', 'In progress'))}</Chip>}
                <ChevronDown size={18} className="tk-chev" />
              </button>
              {!isOpen && <div style={{ padding: '0 14px 12px' }}><Steps12 done={done(tk) ? total : tk.stage - 1} total={total} /></div>}
              {isOpen && <div id={`tkb-${tk.id}`}><TicketDetail tk={tk} onFeedback={(v) => void feedback(tk.id, v)} /></div>}
            </section>
          )
        })}
      </div>
      <HerDock />
    </main>
  )
}
