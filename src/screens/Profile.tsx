import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { ChevronRight, ClipboardList, Eye, LogOut, RotateCcw, Sparkles, Users } from 'lucide-react'
import { Avatar, BackButton, LangSwitch, TitleBand, bi, longDate, usePrefs } from '@s4s/ui'
import { usingMock } from '@/api'
import { resetMock } from '@/api/mock'
import { HerDock } from '@/components/HerDock'
import { markStorySeen, useSession } from '@/lib/session'

function Row({ icon, label, right, to, onClick }: { icon: ReactNode; label: string; right?: ReactNode; to?: string; onClick?: () => void }) {
  const inner = <><span className="yn-icon" style={{ width: 36, height: 36 }}>{icon}</span><span className="grow s14 m">{label}</span>{right ?? <ChevronRight size={18} style={{ color: 'var(--color-grey)' }} />}</>
  const style = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1.5px solid var(--color-sage)', width: '100%', textAlign: 'left' as const }
  if (to) return <Link to={to} style={style}>{inner}</Link>
  if (!onClick) return <div style={style}>{inner}</div>
  return <button type="button" onClick={onClick} style={style}>{inner}</button>
}

/** माझी माहिती: who she is (read-only, her team edits it), language, Hide ₹, her people, sign out. */
export function Profile() {
  const { t, lang, hideMoney, setHideMoney } = usePrefs()
  const { member, signOut } = useSession()
  const navigate = useNavigate()
  if (!member) return null
  const live = member.status === 'live'

  return (
    <main className={`screen ${live ? '' : 'no-dock'}`}>
      <TitleBand title={bi('माझी माहिती', 'My profile')} left={<BackButton to="/me/home" />} />
      <div className="pad" style={{ marginTop: 18 }}>
        <div className="tile row gap12" style={{ padding: '16px 16px 22px' }}>
          <Avatar i={member.avatar} size={80} iconSize={68} />
          <div className="grow">
            <b style={{ fontSize: 19 }}>{t(member.name)} {t(bi('ताई', 'Tai'))}</b>
            <div className="s13 m">{t(member.role)}{(member as any).isLeader ? ` · ${t(bi('गट प्रमुख', 'Group Leader'))}` : ''}</div>
            <div className="s12 m" style={{ opacity: 0.8 }}>{[t((member as any).subcluster), t(member.cluster)].filter(Boolean).join(' · ') || t(member.village)}</div>
          </div>
          <div className="strip" />
        </div>
      </div>
      <div className="pad" style={{ marginTop: 12 }}>
        <div className="card" style={{ padding: '4px 14px' }}>
          {[
            [bi('मोबाईल', 'Mobile'), `+91 ${member.phoneMasked}`],
            [bi('गट कोड', 'Group code'), member.groupCode],
            [bi('सदस्य झाल्यापासून', 'Member since'), longDate(member.joinedOn, lang)],
          ].map(([k, v]) => (
            <div key={(k as { en: string }).en} className="row between" style={{ padding: '10px 0', borderBottom: '1.5px solid var(--color-sage)' }}>
              <span className="mut">{t(k as { mr: string; en: string })}</span><b className="s14 num">{v as string}</b>
            </div>
          ))}
          <div className="mut s12" style={{ padding: '8px 0 6px' }}>{t(bi('माहिती बदलायची असेल तर तुमच्या FE ला सांगा.', 'To change any of this, tell your FE.'))}</div>
        </div>
      </div>
      <div className="pad" style={{ marginTop: 12 }}>
        <div className="card" style={{ padding: '2px 14px' }}>
          <Row icon={<span className="b s12">अ/A</span>} label={t(bi('भाषा', 'Language'))} right={<LangSwitch />} />
          <Row icon={<Eye size={18} />} label={t(bi('रक्कम लपवा (₹)', 'Hide amounts (₹)'))} onClick={() => setHideMoney(!hideMoney)}
            right={<span className={`chip ${hideMoney ? 'chip-ok' : 'chip-plain'}`}>{hideMoney ? t(bi('चालू', 'On')) : t(bi('बंद', 'Off'))}</span>} />
          {live && <Row icon={<Users size={18} />} label={t(bi('माझी माणसं', 'My people'))} to="/team" />}
          {live && <Row icon={<Sparkles size={18} />} label={t(bi('सकाळची गोष्ट पुन्हा पाहा', 'See the morning story again'))} onClick={() => { markStorySeen(''); navigate('/story') }} />}
          <Row icon={<LogOut size={18} />} label={t(bi('बाहेर पडा', 'Sign out'))} onClick={() => void signOut().then(() => navigate('/login', { replace: true }))} right={<span />} />
        </div>
      </div>
      {live && <HerDock />}
    </main>
  )
}
