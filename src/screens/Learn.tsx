import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Award, Check, ChevronRight, Flame, Lock, Play } from 'lucide-react'
import { BrandIcon, Button, Segmented, Sheet, Splash, TitleBand, bi, shortDate, useData, usePrefs } from '@s4s/ui'
import illustration from '@s4s/ui/assets/brand/illustration-woman-tray.jpg'
import { api, type Badge } from '@/api'
import { HerDock } from '@/components/HerDock'

/** Stop centres on a 360 × 568 map (percent positions keep it right on any phone width). */
const STOPS = [
  { x: 110, y: 455, side: 'r' }, { x: 250, y: 375, side: 'l' }, { x: 110, y: 295, side: 'r' },
  { x: 250, y: 215, side: 'l' }, { x: 120, y: 135, side: 'r' }, { x: 240, y: 40, side: 'l' },
] as const
const ROAD = 'M110 568 L110 455 C 110 410, 250 420, 250 375 C 250 330, 110 340, 110 295 C 110 250, 250 260, 250 215 C 250 170, 120 180, 120 135 C 120 90, 240 100, 240 40 L240 -10'
const DONE_ROAD = ['M110 568 L110 455', ' C 110 410, 250 420, 250 375', ' C 250 330, 110 340, 110 295', ' C 110 250, 250 260, 250 215', ' C 250 170, 120 180, 120 135', ' C 120 90, 240 100, 240 40']
type Tab = 'modules' | 'badges'

/**
 * शिकणे · Learn (V4): two groups only, each a full page — Modules (the learning road; tap a module to play its short videos,
 * then its quiz) and Badges (earned, then to earn). `?tab=badges` opens the badges.
 */
export function Learn() {
  const { t, toast } = usePrefs()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'badges' ? 'badges' : 'modules'
  const { data: s, setData } = useData(() => api.learn.state(), [])
  const [badge, setBadge] = useState<Badge | null>(null)
  if (!s) return <Splash />

  const current = s.modules.findIndex((m) => m.status === 'now')
  const roadDone = DONE_ROAD.slice(0, Math.max(1, (current < 0 ? s.modules.length : current) + 1)).join('')
  const goalReady = s.todayDone >= s.dailyGoal && !s.goalClaimed
  const pct = Math.min(100, (s.xp / s.levelMax) * 100)
  const claim = async () => { const r = await api.learn.claimGoal(); setData({ ...s, xp: r.xp, goalClaimed: true }) }
  const earned = s.badges.filter((b) => b.earnedOn)
  const toEarn = s.badges.filter((b) => !b.earnedOn)
  const closest = [...toEarn].filter((b) => b.progress).sort((a, b) => (b.progress!.done / b.progress!.total) - (a.progress!.done / a.progress!.total))[0]
  const modulesDone = s.modules.filter((m) => m.status === 'done').length
  const open = (id: number, status: string) => (status === 'lock'
    ? toast(t(bi('आधीचे मॉड्यूल पूर्ण केल्यावर हे उघडेल.', 'This opens after you finish the module before it.')))
    : navigate(`/learn/module/${id}`))

  return (
    <main className="screen">
      <TitleBand title={bi('शिकणे', 'Learn')} withSwitch
        sub={bi(`शिका व कमवा · स्तर ${s.level} · ${s.village.mr}मध्ये #${s.rank}`, `Learn & Earn · Level ${s.level} · #${s.rank} in ${s.village.en}`)}
        right={<span className="row" style={{ gap: 4, height: 40, padding: '0 12px', borderRadius: 20, background: '#fff', color: 'var(--color-green-text)', fontSize: 16, fontWeight: 700 }} aria-label={t(bi(`सलग ${s.streak} दिवस`, `${s.streak}-day streak`))}><Flame size={18} />{s.streak}</span>} />
      <Segmented label={t(bi('शिकणे', 'Learn'))} value={tab} onChange={(k) => setParams(k === 'badges' ? { tab: 'badges' } : {}, { replace: true })}
        items={[
          { key: 'modules' as Tab, label: <>{t(bi('मॉड्यूल', 'Modules'))} <small className="seg-count">{modulesDone}/{s.modules.length}</small></> },
          { key: 'badges' as Tab, label: <>{t(bi('बॅज', 'Badges'))} <small className="seg-count">{earned.length}/{s.badges.length}</small></> },
        ]} />

      {tab === 'modules' ? (
        <>
          <div className="pad" style={{ marginTop: 12 }}>
            <div className="row" style={{ gap: 8 }}>
              <div style={{ flex: 1, height: 12, borderRadius: 6, background: 'var(--color-sage)', overflow: 'hidden' }} role="progressbar" aria-valuenow={s.xp} aria-valuemax={s.levelMax}>
                <i style={{ display: 'block', width: `${pct}%`, height: '100%', background: 'var(--grad)', borderRadius: 6, transition: 'width .4s' }} />
              </div>
              <span className="s12 b">{s.xp.toLocaleString('en-IN')}/{s.levelMax.toLocaleString('en-IN')} XP</span>
            </div>
            <div className="mut s12 mt4">{t(s.levelName)} · {t(bi(`आजचे ध्येय ${Math.min(s.todayDone, s.dailyGoal)}/${s.dailyGoal} व्हिडिओ`, `Today's goal ${Math.min(s.todayDone, s.dailyGoal)}/${s.dailyGoal} videos`))}</div>
            {goalReady && <Button kind="ok" full className="mt10" style={{ height: 46 }} onClick={() => void claim()}><Award size={20} />{t(bi('आजचे ध्येय पूर्ण · +50 XP घ्या', "Today's goal done · claim +50 XP"))}</Button>}
          </div>

          <div style={{ position: 'relative', width: '100%', maxWidth: 430, aspectRatio: '360 / 568', marginTop: 4, overflow: 'hidden' }}>
            <svg width="100%" height="100%" viewBox="0 0 360 568" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
              <defs><linearGradient id="road" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#6AA64A" /><stop offset="1" stopColor="#9DCB3B" /></linearGradient></defs>
              <g fill="#DBEDE8"><path d="M0 250 q60 -18 120 6 t140 -4 t100 10 v60 h-360z" /><path d="M0 420 q80 -20 160 4 t200 -6 v70 h-360z" /><path d="M0 70 q90 -16 180 4 t180 -4 v50 h-360z" /></g>
              <path d={ROAD} fill="none" stroke="#D6E4D3" strokeWidth="30" strokeLinecap="round" />
              <path d={ROAD} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="8 10" strokeLinecap="round" />
              <path d={roadDone} fill="none" stroke="url(#road)" strokeWidth="10" strokeLinecap="round" />
            </svg>
            <BrandIcon name="r2c5" size={50} style={{ position: 'absolute', left: '79%', top: '21%', opacity: 0.55 }} />
            <BrandIcon name="r5c8" size={40} style={{ position: 'absolute', left: '5%', top: '33%', opacity: 0.55 }} />
            <BrandIcon name="r4c9" size={48} style={{ position: 'absolute', left: '80%', top: '51%', opacity: 0.55 }} />
            <BrandIcon name="r2c3" size={48} style={{ position: 'absolute', left: '4%', top: '63%', opacity: 0.55 }} />

            {s.modules.slice(0, 6).map((m, i) => {
              const p = STOPS[i]
              return (
                <button key={m.id} type="button" onClick={() => open(m.id, m.status)} className={`stop ${m.status} ${p.side === 'l' ? 'rev' : ''}`}
                  style={{ left: `${(p.x / 360) * 100}%`, top: `${(p.y / 568) * 100}%`, opacity: i === 5 ? 0.75 : 1 }} aria-label={`${t(m.name)} · ${m.done}/${m.total}`}>
                  <span>
                    <BrandIcon name={m.icon} size={m.status === 'now' ? 44 : 36} />
                    {m.status === 'done' && <em><Check size={12} strokeWidth={3.4} /></em>}
                    {m.status === 'lock' && <em><Lock size={12} /></em>}
                  </span>
                  <b>{t(m.name)}{m.status === 'now' && <em>{m.done}/{m.total}</em>}</b>
                </button>
              )
            })}

            {s.next && (
              <Link to={`/learn/module/${s.next.moduleId}?v=${s.next.videoId}`} className="tile dark row" style={{ position: 'absolute', left: 16, right: 16, bottom: 8, borderRadius: 22, padding: 10, gap: 12, zIndex: 3 }}>
                <span style={{ width: 46, height: 72, borderRadius: 12, background: `#fff url(${illustration}) center 30%/170% auto no-repeat`, flex: 'none', position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 8, top: 21, width: 30, height: 30, borderRadius: 15, background: 'var(--grad)', color: 'var(--color-charcoal)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Play size={15} strokeWidth={2.6} /></span>
                </span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--color-lime)', fontWeight: 700 }}>{t(bi('पुढचा व्हिडिओ', 'Next video'))} · +{s.reelXp} XP</span>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700, lineHeight: 1.35, marginTop: 2 }}>{t(s.next.title)}</span>
                </span>
                <ChevronRight size={20} style={{ color: 'var(--color-lime)' }} />
              </Link>
            )}
          </div>
        </>
      ) : (
        <section className="pad" style={{ marginTop: 14 }} aria-label={t(bi('बॅज', 'Badges'))}>
          <div className="badge-sum">
            <span className="bs-medal"><Award size={30} /></span>
            <span className="grow">
              <b className="s18">{t(bi(`${s.badges.length} पैकी ${earned.length} बॅज मिळाले`, `${earned.length} of ${s.badges.length} badges earned`))}</b>
              <span className="bs-bar"><i style={{ width: `${(earned.length / s.badges.length) * 100}%` }} /></span>
              {closest && <span className="s12 m">{t(bi(`पुढचा: ${closest.name.mr} · ${closest.progress!.done}/${closest.progress!.total}`, `Next up: ${closest.name.en} · ${closest.progress!.done}/${closest.progress!.total}`))}</span>}
            </span>
          </div>
          <div className="row between" style={{ marginTop: 18 }}><b className="s16">{t(bi('मिळालेले', 'Earned'))}</b><span className="mut s12">{earned.length}</span></div>
          <div className="badge-grid v4">
            {earned.map((b) => <BadgeTile key={b.id} b={b} onOpen={setBadge} />)}
          </div>
          <div className="row between" style={{ marginTop: 18 }}><b className="s16">{t(bi('मिळवायचे', 'To earn'))}</b><span className="mut s12">{toEarn.length}</span></div>
          <div className="badge-grid v4" style={{ marginBottom: 12 }}>
            {toEarn.map((b) => <BadgeTile key={b.id} b={b} onOpen={setBadge} />)}
          </div>
        </section>
      )}

      <Sheet open={!!badge} onClose={() => setBadge(null)} label={badge ? t(badge.name) : ''}>
        {badge && (
          <div className="center">
            <span className={`badge big ${badge.earnedOn ? 'earned' : 'locked'}`}><span className="medallion"><BrandIcon name={badge.icon} size={56} /></span></span>
            <div className="s18 b" style={{ marginTop: 10 }}>{t(badge.name)}</div>
            <div className="s14 m" style={{ marginTop: 4 }}>{t(badge.how)}</div>
            <div style={{ marginTop: 12 }}>{badge.earnedOn
              ? <span className="chip chip-ok" style={{ height: 34 }}><Award size={16} />{t(bi(`मिळाला · ${shortDate(badge.earnedOn, 'mr')}`, `Earned · ${shortDate(badge.earnedOn, 'en')}`))}</span>
              : badge.progress && <span className="chip chip-plain" style={{ height: 34 }}>{t(bi(`अजून ${badge.progress.total - badge.progress.done} बाकी`, `${badge.progress.total - badge.progress.done} to go`))} · {badge.progress.done}/{badge.progress.total}</span>}</div>
          </div>
        )}
      </Sheet>
      <HerDock />
    </main>
  )
}

function BadgeTile({ b, onOpen }: { b: Badge; onOpen: (b: Badge) => void }) {
  const { t, lang } = usePrefs()
  return (
    <button type="button" className={`badge ${b.earnedOn ? 'earned' : 'locked'}`} onClick={() => onOpen(b)} aria-label={t(b.name)}>
      <span className="medallion"><BrandIcon name={b.icon} size={40} />{!b.earnedOn && <span className="lock"><Lock size={12} strokeWidth={2.6} /></span>}</span>
      <b>{t(b.name)}</b>
      {b.earnedOn ? <small>{shortDate(b.earnedOn, lang)}</small> : b.progress ? <span className="bp"><i style={{ width: `${(b.progress.done / b.progress.total) * 100}%` }} /></span> : null}
      {!b.earnedOn && b.progress && <small>{b.progress.done}/{b.progress.total}</small>}
    </button>
  )
}
