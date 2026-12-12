import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, ChevronRight, Users, Wrench } from 'lucide-react'
import {
  BellButton, BrandIcon, HeroCard, HideMoneyButton, LangSwitch, Monogram, Money, Pair, Sheet, SwipeCards,
  bi, dayLabel, dayNum, kg, monthShort, shortDate, useData, usePrefs, type Lang,
} from '@s4s/ui'
import { api, type AppNotification } from '@/api'
import { HerDock } from '@/components/HerDock'
import { WeatherCard } from '@/components/home/WeatherCard'
import { ShedStockCard } from '@/components/home/ShedStockCard'
import { DryBagsCard } from '@/components/home/DryBagsCard'
import { TopThreeCard } from '@/components/home/TopThreeCard'
import { storySeenOn, useSession } from '@/lib/session'

const span = (from: string, to: string, lang: Lang) => (!from || !to ? '' : from.slice(0, 7) === to.slice(0, 7)
  ? `${dayNum(from)}–${dayNum(to)} ${monthShort(to, lang)}`
  : `${shortDate(from, lang)} – ${shortDate(to, lang)}`)

/**
 * होम · Home (V4): Recent / this month / this year cards, grade + earnings, My team and Maintenance issue as two simple buttons
 * (Track repair once one is open), then "Today" (7-day weather, shed stock with the RM order) and "This month" (crop to dry bags, top 3 vs me).
 * V4 also softens the card colours.
 */
export function Today() {
  const { t, lang } = usePrefs()
  const { member } = useSession()
  const navigate = useNavigate()
  const { data: d, setData } = useData(() => api.today(), [])
  const { data: weather } = useData(() => api.home.weather(), [])
  const { data: stock, setData: setStock } = useData(() => api.home.stock(), [])
  const { data: bags } = useData(() => api.home.dryBags(), [])
  const { data: top } = useData(() => api.home.topThree(), [])
  const [notifs, setNotifs] = useState<AppNotification[] | null>(null)

  useEffect(() => { if (d && !storySeenOn()) navigate('/me/story', { replace: true }) }, [d, navigate])

  const openNotifs = async () => { setNotifs(await api.notifications()); void api.markNotificationsRead(); if (d) setData({ ...d, unreadNotifications: 0 }) }
  if (!member) return null
  const kgUnit = t(bi('किलो', 'kg'))

  return (
    <main className="screen">
      <div className="pad row between" style={{ paddingTop: 12 }}>
        <Monogram />
        <div className="row gap8"><LangSwitch /><BellButton unread={!!d?.unreadNotifications} onClick={() => void openNotifs()} /></div>
      </div>
      <Link to="/profile" className="pad row between" style={{ marginTop: 20, display: 'flex' }}>
        <div>
          <div className="greeting">{t(bi(`नमस्कार, ${member.callName.mr} ताई`, `Namaste, ${member.callName.en} Tai`))}</div>
          <div className="mut" style={{ marginTop: 2 }}>
            {[t((member as any).subcluster), t(member.cluster)].filter(Boolean).join(' · ') || t(member.role)}
            {(member as any).isLeader && <span className="chip chip-ok" style={{ marginLeft: 8, fontSize: 11, padding: '2px 8px' }}>{t(bi('गट प्रमुख', 'Group Leader'))}</span>}
          </div>
        </div>
        <ChevronRight size={18} style={{ color: 'var(--color-grey)' }} />
      </Link>

      {!d ? <div className="pad" style={{ marginTop: 18 }}><div className="skeleton" style={{ height: 206 }} /></div> : (
        <>
          <div style={{ marginTop: 18 }}>
            <SwipeCards single label={t(bi('अलीकडील, या महिन्यात आणि या वर्षी', 'Recent, this month and this year'))}>
              <HeroCard
                head={<div className="row between"><div className="row gap8"><b className="s16">{t(bi('अलीकडील', 'Recent'))}</b><span className="mut">{d.recent.isYesterday ? `${t(bi('काल', 'Yesterday'))} · ` : ''}{dayLabel(d.recent.date, lang)}</span></div><BrandIcon name="r2c9" size={30} /></div>}
                value={kg(d.recent.processedKg)} unit={kgUnit} caption={t(bi('प्रक्रिया प्रमाण', 'Processed'))}
                pair={<Pair
                  left={{ label: t(bi('वाया', 'Wastage')), value: `${d.recent.wastagePct}%`, extra: d.recent.wastageLow ? <em><Check size={14} />{t(bi('कमी', 'low'))}</em> : undefined }}
                  right={{ label: t(bi('SFG रवानगी', 'SFG dispatch')), value: <>{kg(d.recent.sfgDispatchKg)} <small>{kgUnit}</small></> }} />} />
              <HeroCard
                head={<div className="row between"><div className="row gap8"><b className="s16">{t(bi('या महिन्यात', 'This month'))}</b><span className="mut">MTD · {span(d.month.from, d.month.to, lang)}</span></div><BrandIcon name="r4c9" size={30} /></div>}
                value={kg(d.month.processedKg)} unit={kgUnit} caption={t(bi('प्रक्रिया प्रमाण', 'Processed'))}
                pair={<Pair items={[
                  { label: t(bi('दिवस', 'Days')), value: d.month.daysProcessed },
                  { label: t(bi('वाया', 'Wastage')), value: `${d.month.wastagePct}%` },
                  { label: t(bi('SFG रवानगी', 'SFG dispatch')), value: <>{kg(d.month.sfgDispatchKg)} <small>{kgUnit}</small></> },
                ]} />} />
              <HeroCard
                head={<div className="row between"><div className="row gap8"><b className="s16">{t(bi('या वर्षी', 'This year'))}</b><span className="mut">YTD · {span(d.year.from, d.year.to, lang)}</span></div><BrandIcon name="r2c3" size={30} /></div>}
                value={Math.round(d.year.processedKg).toLocaleString('en-IN')} unit={kgUnit} caption={t(bi('प्रक्रिया प्रमाण', 'Processed'))}
                pair={<Pair items={[
                  { label: t(bi('दिवस', 'Days')), value: d.year.daysProcessed },
                  { label: t(bi('वाया', 'Wastage')), value: `${d.year.wastagePct}%` },
                  { label: t(bi('SFG रवानगी', 'SFG dispatch')), value: <>{Math.round(d.year.sfgDispatchKg).toLocaleString('en-IN')} <small>{kgUnit}</small></> },
                ]} />} />
            </SwipeCards>
          </div>

          <div className="pad" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18 }}>
            <Link to="/work/quality" className="card stat-tile">
              <span className="mut">{t(bi('गुणवत्ता श्रेणी', 'Quality grade'))}</span>
              <b className="grade-letter">{d.grade}</b>
              <span className="mut s12">{t(bi('A सर्वोत्तम', 'A is best'))}</span>
            </Link>
            <div className="tile dark stat-tile" role="link" tabIndex={0} onClick={() => navigate('/work/earnings')} onKeyDown={(e) => e.key === 'Enter' && navigate('/work/earnings')} style={{ cursor: 'pointer' }}>
              <div className="row between">
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-lime)' }}>{t(bi(`कमाई · ${monthShort(d.earnings.to, 'mr')}`, `Earnings · ${monthShort(d.earnings.to, 'en')}`))}</span>
                <span onClick={(e) => e.stopPropagation()}><HideMoneyButton className="" style={{ color: '#fff', opacity: 0.7, display: 'flex' }} /></span>
              </div>
              <b style={{ fontSize: 30, lineHeight: 1.15, marginTop: 'auto' }}><Money value={d.earnings.amount} /></b>
              <span style={{ fontSize: 12, opacity: 0.75 }}>{span(d.earnings.from, d.earnings.to, lang)}</span>
            </div>
          </div>

          <nav className="pad home-links" aria-label={t(bi('लवकर जा', 'Quick links'))}>
            <Link to="/team" className="hl-btn">
              <span className="hl-ic team"><Users size={17} /></span>
              <b>{t(bi('माझी टीम', 'My team'))}</b><ChevronRight size={18} />
            </Link>
            {d.openTicket ? (
              <Link to={`/help/complaints?open=${d.openTicket.id}`} className="hl-btn track">
                <span className="hl-ic"><Wrench size={17} /></span>
                <b>{t(bi('दुरुस्ती पाहा', 'Track repair'))}<small>{t(bi(`टप्पा ${d.openTicket.stage} / 4`, `Step ${d.openTicket.stage} of 4`))}</small></b><ChevronRight size={18} />
              </Link>
            ) : (
              <Link to="/help/maintenance" className="hl-btn">
                <span className="hl-ic"><Wrench size={17} /></span>
                <b>{t(bi('देखभाल समस्या', 'Maintenance issue'))}</b><ChevronRight size={18} />
              </Link>
            )}
          </nav>

          <div className="pad home-sec"><b>{t(bi('आज', 'Today'))}</b><span>{t(bi('हवामान आणि शेडमधील साठा', 'Weather and the stock in your shed'))}</span></div>
          <div className="pad col gap12" style={{ marginTop: 8 }}>
            {weather ? <WeatherCard w={weather} /> : <div className="skeleton" style={{ height: 300 }} />}
            {stock ? <ShedStockCard s={stock} onChange={setStock} /> : <div className="skeleton" style={{ height: 260 }} />}
          </div>

          <div className="pad home-sec"><b>{t(bi('हा महिना', 'This month'))}</b><span>{t(bi('प्रक्रिया आणि क्रमवारी', 'Processing and ranking'))}</span></div>
          <div className="pad col gap12" style={{ marginTop: 8, marginBottom: 8 }}>
            {bags ? <DryBagsCard data={bags} /> : <div className="skeleton" style={{ height: 260 }} />}
            {top ? <TopThreeCard b={top} /> : <div className="skeleton" style={{ height: 320 }} />}
          </div>
        </>
      )}

      <Sheet open={!!notifs} onClose={() => setNotifs(null)} label={t(bi('सूचना', 'Notifications'))}>
        <b className="s16">{t(bi('सूचना', 'Notifications'))}</b>
        <div className="mt8">
          {notifs?.map((n) => (
            <button key={n.id} type="button" className="notif" onClick={() => { setNotifs(null); if (n.link) navigate(n.link) }}>
              <span className={`dot ${n.read ? 'read' : ''}`} />
              <span className="grow"><b className="s14" style={{ display: 'block' }}>{t(n.title)}</b><span className="mut">{t(n.body)}</span></span>
              <span className="mut s12">{shortDate(n.date, lang)}</span>
            </button>
          ))}
        </div>
      </Sheet>
      <HerDock />
    </main>
  )
}
