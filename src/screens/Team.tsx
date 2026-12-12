import { useState } from 'react'
import { useNavigate } from 'react-router'
import { MessageCircle, Phone, Star } from 'lucide-react'
import { Avatar, BackButton, BrandIcon, ListenButton, Splash, TitleBand, bi, shortDate, tel, useData, usePrefs, weekday, whatsapp } from '@s4s/ui'
import { api } from '@/api'
import { useSession } from '@/lib/session'
import { PersonFace } from '@/components/PersonFace'

/** People sit on rings around her: the closer the ring, the earlier you call. Positions are % of a 360 × 290 box. */
const SPOTS: Record<string, { x: number; y: number; size: number }> = {
  fe: { x: 69, y: 26, size: 62 },
  fc: { x: 18, y: 66, size: 52 },
  cm: { x: 82, y: 82, size: 46 },
}
const fmt = (p: string) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`
const ORDER_WORD = [bi('पहिला फोन', '1st call'), bi('दुसरा फोन', '2nd call'), bi('तिसरा फोन', '3rd call')]

/**
 * माझी टीम · My team (V4): the V2 ring layout is back — she is in the centre, her FE, FC and CM sit on rings
 * (the closer the ring, the earlier you call), shown with the S4S man avatars. Tap a person for the V3 contact card:
 * name, role, phone number, Call, WhatsApp, Listen, when to call, and the next visit with a rating.
 */
export function Team() {
  const navigate = useNavigate()
  const { t, lang } = usePrefs()
  const { member } = useSession()
  const { data, setData } = useData(() => api.team(), [])
  const [selId, setSelId] = useState('fe')
  if (!data) return <Splash />
  const idx = Math.max(0, data.people.findIndex((p) => p.id === selId))
  const sel = data.people[idx]
  const stars = data.ratings?.[sel.id] ?? 0
  const s = SPOTS[sel.id]
  const rate = (n: number) => { setData({ ...data, ratings: { ...data.ratings, [sel.id]: n } }); void api.rateVisit(sel.id, n) }

  return (
    <main className="screen no-dock">
      <TitleBand title={bi('माझी टीम', 'My team')} sub={bi('आधी जवळच्या वर्तुळातील व्यक्तीला फोन करा', 'Call the closest circle first')} left={<BackButton onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/me/home'))} />} />

      <div className="team-ring" role="radiogroup" aria-label={t(bi('माझी टीम', 'My team'))}>
        <svg width="100%" height="100%" viewBox="0 0 360 290" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
          <circle cx="180" cy="145" r="140" fill="none" stroke="#D6E4D3" strokeWidth="2" strokeDasharray="3 6" />
          <circle cx="180" cy="145" r="110" fill="none" stroke="#D6E4D3" strokeWidth="2" strokeDasharray="3 6" />
          <circle cx="180" cy="145" r="76" fill="none" stroke="#6AA64A" strokeWidth="2.5" strokeDasharray="3 6" />
          <circle cx="180" cy="145" r="46" fill="#D6E4D3" />
          {s && <line x1="180" y1="145" x2={(s.x / 100) * 360} y2={(s.y / 100) * 290} stroke="#464548" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" />}
        </svg>
        <div className="person" style={{ left: '50%', top: '50%' }}>
          <span className="you-face"><Avatar i={member?.avatar ?? 4} size={58} /></span>
          <b>{t(bi('तुम्ही', 'You'))}</b>
        </div>
        {data.people.map((p) => {
          const sp = SPOTS[p.id] ?? SPOTS[p.roleCode.toLowerCase()]
          if (!sp) return null
          const on = p.id === selId
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} className={`person ${on ? 'on' : ''}`} style={{ left: `${sp.x}%`, top: `${sp.y}%` }} onClick={() => setSelId(p.id)} aria-label={`${t(p.name)} · ${p.roleCode}`}>
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <span className="ring-face"><PersonFace p={p} size={sp.size} /></span>
                <span className="rank">{p.rank}</span>
              </span>
              <b>{t(p.short)} <small>{p.roleCode}</small></b>
            </button>
          )
        })}
      </div>

      <div className="pad" style={{ marginTop: 4 }}>
        <section className="contact-card" aria-live="polite" aria-label={t(sel.name)}>
          <div className="row gap12">
            <span className="cc-face"><PersonFace p={sel} size={60} /><span className="cc-role">{sel.roleCode}</span></span>
            <div className="grow" style={{ minWidth: 0 }}>
              <span className="cc-order">{t(ORDER_WORD[idx] ?? ORDER_WORD[2])}</span>
              <b className="cc-name">{t(sel.name)}</b>
              <div className="mut s12">{t(sel.role)}</div>
              <a href={tel(sel.phone)} className="cc-phone num">{fmt(sel.phone)}</a>
            </div>
            <ListenButton compact text={bi(`${sel.name.mr}. ${sel.role.mr}. फोन ${sel.phone.split('').join(' ')}. ${sel.when.mr}`, `${sel.name.en}. ${sel.role.en}. Phone ${sel.phone.split('').join(' ')}. ${sel.when.en}`)} />
          </div>
          <p className="cc-when">{t(sel.when)}</p>
          <div className="cc-actions">
            <a href={tel(sel.phone)} className="btn btn-pri"><Phone size={19} />{t(bi('फोन करा', 'Call'))}</a>
            <a href={whatsapp(sel.phone)} target="_blank" rel="noreferrer" className="btn wa"><MessageCircle size={19} />WhatsApp</a>
          </div>
          {sel.id === data.nextVisit.personId && (
            <div className="cc-visit">
              <span className="s13 m">{t(bi('पुढची भेट', 'Next visit'))} · <b>{weekday(data.nextVisit.date, lang)}, {shortDate(data.nextVisit.date, lang)}</b></span>
              <span className="row" role="radiogroup" aria-label={t(bi('मागच्या भेटीला गुण द्या', 'Rate the last visit'))}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n}`} onClick={() => rate(n)} style={{ padding: 1, color: n <= stars ? 'var(--color-green)' : 'var(--color-sage)' }}>
                    <Star size={17} fill="currentColor" />
                  </button>
                ))}
              </span>
            </div>
          )}
        </section>
      </div>

      <div className="pad" style={{ marginTop: 10, marginBottom: 20 }}>
        <div className="tile row" style={{ gap: 8, padding: '10px 12px', borderRadius: 18, fontSize: 12, fontWeight: 500 }}>
          <BrandIcon name="r3c7" size={30} />
          <span style={{ flex: 1, lineHeight: 1.4 }}>{t(bi(`FE ला जमले नाही तर ${data.people[1]?.short.mr} (FC), मोठी अडचण असल्यास ${data.people[2]?.short.mr} (CM)`, `If your FE can't help, call ${data.people[1]?.short.en} (FC); for serious problems, ${data.people[2]?.short.en} (CM)`))}</span>
        </div>
      </div>
    </main>
  )
}
