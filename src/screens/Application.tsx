import { Link } from 'react-router'
import { CircleUser, Phone } from 'lucide-react'
import { Avatar, ListenButton, Splash, StageJourney, TitleBand, bi, shortDate, tel, useData, usePrefs, type BrandIconName } from '@s4s/ui'
import { api, type ApplicationStage } from '@/api'
import { HerDock } from '@/components/HerDock'
import { useSession } from '@/lib/session'

const ICONS: Record<ApplicationStage['key'], BrandIconName> = { sourcing: 'r2c5', audit: 'r3c3', documents: 'r4c5', kyc: 'r3c10', banking: 'r2c1', install: 'r4c8' }

/** माझा अर्ज: what happens next, where her application is, and her LG's number. Same stages the team sees. */
export function MyApplication() {
  const { t, lang } = usePrefs()
  const { member } = useSession()
  const { data: a } = useData(() => api.application(), [])
  if (!a || !member) return <Splash />
  const live = member.status === 'live'
  const now = a.stages.find((s) => s.status === 'now')

  return (
    <main className={`screen ${live ? '' : 'no-dock'}`}>
      <TitleBand title={bi('माझा अर्ज', 'My application')}
        right={<div className="row gap8">
          <ListenButton onBand text={bi(`पुढे काय? ${a.nextAction.mr}${now ? ` आता: ${now.title.mr}.` : ''}`, `What next? ${a.nextAction.en}${now ? ` Now: ${now.title.en}.` : ''}`)} />
          {!live && <Link to="/profile" className="ib on-band" aria-label={t(bi('माझी माहिती', 'My profile'))}><CircleUser size={20} /></Link>}
        </div>} />

      <div className="pad" style={{ marginTop: 20 }}>
        <div className="tile" style={{ padding: '14px 16px', borderRadius: 22 }}>
          <span className="s13 m">{t(bi('पुढे काय?', 'What next?'))}</span>
          <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.35, marginTop: 2 }}>{t(a.nextAction)}</div>
        </div>
      </div>

      <div className="pad" style={{ marginTop: 12 }}>
        <div className="card" style={{ padding: '14px 16px 6px' }}>
          <StageJourney steps={a.stages.map((s) => ({
            icon: ICONS[s.key], title: t(s.title), date: s.date ? shortDate(s.date, lang) : s.status === 'now' && s.bankStepsDone != null ? t(bi(`12 पैकी ${s.bankStepsDone + 1} टप्पे`, `step ${s.bankStepsDone + 1} of 12`)) : undefined,
            status: s.status, steps12: s.bankStepsDone, nowText: s.nowText ? t(s.nowText) : undefined,
          }))} />
        </div>
      </div>

      <div className="pad" style={{ marginTop: 12 }}>
        <div className="card row between" style={{ padding: '10px 14px' }}>
          <div className="row gap10"><Avatar i={a.lg.avatar} /><div><b className="s14">{t(a.lg.name)}</b><div className="mut s12">{t(a.lg.role)}</div></div></div>
          <a href={tel(a.lg.phone)} className="btn btn-ok xs"><Phone size={16} />{t(bi('फोन', 'Call'))}</a>
        </div>
      </div>
      {live && <HerDock />}
    </main>
  )
}
