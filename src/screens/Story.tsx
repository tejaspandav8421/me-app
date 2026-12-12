import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Clock, Droplet, Flame, Palette, Phone, Play, Ruler, Sun, TrendingUp, X } from 'lucide-react'
import illustration from '@s4s/ui/assets/brand/illustration-woman-tray.jpg'
import { Avatar, BrandIcon, GradeBadge, ListenButton, Money, Monogram, Splash, bi, dayNum, longDate, monthLong, monthShort, shortDate, tel, useData, useMask, usePrefs, weekday, type Bi } from '@s4s/ui'
import { api } from '@/api'
import { markStorySeen, useSession } from '@/lib/session'
import { clock } from '@/lib/crops'
import { PersonFace } from '@/components/PersonFace'

const SECONDS = 8
/** V4: Greeting · Processed quantity · Quality · Earning · Reels · FE / CM / FC visit plan. */
const STEPS = 6
/** The first screen holds the whole day, so it stays a little longer. */
const STEP_SECONDS = [11, SECONDS, SECONDS, SECONDS, 10, SECONDS]
const MEDAL = ['#C9A227', '#9EA7AE', '#B87333']
const GRADE_WORD: Record<string, Bi> = { A: bi('उत्तम', 'Best'), B: bi('चांगली', 'Good'), C: bi('सुधारणा हवी', 'Needs work'), D: bi('कमी', 'Low') }
const WEEK_LETTER = { mr: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'], en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] }

/** Good morning / afternoon / evening, from the phone's clock. */
function greetWord(hour: number): Bi {
  if (hour < 12) return bi('शुभ सकाळ', 'Good morning')
  if (hour < 17) return bi('शुभ दुपार', 'Good afternoon')
  return bi('शुभ संध्याकाळ', 'Good evening')
}

/** Counts up to `to` once (skipped when the phone asks for reduced motion). */
function useCountUp(to: number, ms = 1100) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(to); return }
    let raf = 0
    const t0 = performance.now()
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}

/** S-2: the processing scene (drawn, animated): raw slices go into the solar dryer and come out as dry flakes in a sack. */
function DryingScene() {
  return (
    <svg viewBox="0 0 320 190" className="drying-scene" role="img" aria-label="">
      <defs>
        <radialGradient id="ds-sky" cx="0.8" cy="0.15" r="0.9"><stop offset="0" stopColor="#FFF3C9" /><stop offset="0.55" stopColor="#EEF6EA" /><stop offset="1" stopColor="#F6FAF5" /></radialGradient>
        <linearGradient id="ds-panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9DCB3B" /><stop offset="1" stopColor="#6AA64A" /></linearGradient>
      </defs>
      <rect width="320" height="190" rx="24" fill="url(#ds-sky)" />
      <g className="ds-sun"><circle cx="262" cy="38" r="17" fill="#EDBB45" />
        <g className="ds-rays" stroke="#EDBB45" strokeWidth="3.5" strokeLinecap="round">{Array.from({ length: 8 }, (_, i) => <line key={i} x1="262" y1="9" x2="262" y2="15" transform={`rotate(${i * 45} 262 38)`} />)}</g></g>
      <rect x="0" y="160" width="320" height="30" fill="#D6E4D3" />
      {/* basket of raw slices */}
      <path d="M22 132 h56 l-7 30 h-42 z" fill="#C9A27A" stroke="#8E6F4E" strokeWidth="2.5" strokeLinejoin="round" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={32 + i * 9} cy={128 - (i % 2) * 5} r="7" fill="#E7A6C4" stroke="#B03A70" strokeWidth="2" />)}
      {/* solar conduction dryer */}
      <polygon points="104,92 206,74 212,98 110,116" fill="url(#ds-panel)" stroke="#336826" strokeWidth="3" strokeLinejoin="round" />
      <rect x="108" y="116" width="102" height="46" rx="8" fill="#fff" stroke="#336826" strokeWidth="3" />
      <g stroke="#6AA64A" strokeWidth="2.5" strokeLinecap="round"><line x1="118" y1="130" x2="200" y2="130" /><line x1="118" y1="146" x2="200" y2="146" /></g>
      {/* slices travelling: raw → dryer → dry flakes → sack */}
      {[0, 1, 2].map((i) => <circle key={`in${i}`} className="ds-in" style={{ animationDelay: `${i * 0.9}s` }} cx="62" cy="122" r="6" fill="#E7A6C4" stroke="#B03A70" strokeWidth="2" />)}
      {[0, 1, 2].map((i) => <rect key={`out${i}`} className="ds-out" style={{ animationDelay: `${0.45 + i * 0.9}s` }} x="206" y="130" width="10" height="6" rx="2" fill="#F1D79A" stroke="#A8661C" strokeWidth="1.5" />)}
      {/* SFG sack */}
      <path d="M244 112 q-6 -10 6 -14 h30 q12 4 6 14 q14 14 8 42 q-28 10 -58 0 q-6 -28 8 -42 z" fill="#F2EBDD" stroke="#8E6F4E" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="266" y="142" textAnchor="middle" fontSize="12" fontWeight="700" fill="#336826" fontFamily="Poppins, sans-serif">SFG</text>
    </svg>
  )
}

/**
 * The morning story (V4): six full-screen cards that move on by themselves.
 * 1 greeting with the whole day in one card (tap a line to jump to it) · 2 processed quantity · 3 quality (the V2 screen + SFG quantity) ·
 * 4 earnings after deduction (back from V2) · 5 reels and rank, with the week's streak and what it takes to move up · 6 who visits, when.
 */
export function Story() {
  const { t, lang } = usePrefs()
  const mask = useMask()
  const { member } = useSession()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const { data: s } = useData(() => api.story(), [])
  const kgCount = useCountUp(s?.monthKg ?? 0)
  if (!s) return <Splash />

  const finish = () => { markStorySeen(s.date); navigate('/me/home', { replace: true }) }
  const next = () => (step < STEPS - 1 ? setStep(step + 1) : finish())
  const back = () => setStep(Math.max(0, step - 1))
  const more = s.monthKg - s.previousMonthKg
  const prevName = { mr: monthLong(s.previousMonth, 'mr'), en: monthLong(s.previousMonth, 'en') }
  const fe = s.visit.person
  const name: Bi = member?.callName ?? bi('ताई', 'Tai')
  const q = s.quality
  const e = s.earnings
  const L = s.learning
  const kgU = t(bi('किलो', 'kg'))
  const visitTime = clock(s.visit.time, lang)
  const hello = greetWord(new Date().getHours())
  const mtdSpan = { mr: `${dayNum(e.from)}–${dayNum(e.to)} ${monthShort(e.to, 'mr')}`, en: `${dayNum(e.from)}–${dayNum(e.to)} ${monthShort(e.to, 'en')}` }
  const openReel = () => { markStorySeen(s.date); navigate(`/me/learn/module/${L.reel.moduleId}?v=${L.reel.id}`) }
  const days = L.week.map((_, i) => { const d = new Date(`${s.date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - (L.week.length - 1 - i)); return WEEK_LETTER[lang][d.getUTCDay()] })
  const money = (n: number) => mask(`₹${n.toLocaleString('en-IN')}`)

  const speech: Bi[] = [
    bi(`${hello.mr}, ${name.mr}! तुमच्या मेहनतीचं फळ दिसतंय. या महिन्यात ${s.monthKg} किलो प्रक्रिया, गुणवत्ता श्रेणी ${q.grade}, आणि आजची रील पाहून ${L.reel.xp} XP मिळवा.`,
      `${hello.en}, ${name.en}! Your hard work is showing. ${s.monthKg} kilos processed this month, quality grade ${q.grade}, and ${L.reel.xp} XP waiting in today's reel.`),
    bi(`या महिन्यात तुम्ही ${s.monthKg} किलो वाळवले. ${prevName.mr}पेक्षा ${more} किलो जास्त. ${s.batches} बॅच.`, `This month you dried ${s.monthKg} kilos, ${more} more than ${prevName.en}, in ${s.batches} batches.`),
    bi(`${shortDate(q.date, 'mr')} च्या स्लॉटची गुणवत्ता श्रेणी ${q.grade}. ${q.sfgKg} किलो SFG, एकूण ${q.totalBags} बॅग. ओलावा ${q.moisture}, रंग ${q.color}, आकार ${q.size}.`,
      `Your ${shortDate(q.date, 'en')} slot is grade ${q.grade}. ${q.sfgKg} kilos of SFG in ${q.totalBags} bags. Moisture ${q.moisture}, colour ${q.color}, size ${q.size}.`),
    bi(`कपात वजा करून या महिन्यात तुमची कमाई ${e.mtdNet} रुपये. ${e.year} मध्ये आतापर्यंत ${e.ytdNet} रुपये.`, `After deductions you earned ${e.mtdNet} rupees this month, and ${e.ytdNet} rupees so far in ${e.year}.`),
    bi(`आजची रील पाहा आणि ${L.reel.xp} XP मिळवा. शिकण्यात तुम्ही ${L.me.rankOf} पैकी ${L.me.rank} व्या आहात.${L.climb ? ` आणखी ${L.climb.modules} मॉड्यूल पूर्ण केले की ${L.climb.rank} व्या क्रमांकावर याल.` : ''}`,
      `Watch today's reel and earn ${L.reel.xp} XP. In learning you are ${L.me.rank} of ${L.me.rankOf}.${L.climb ? ` Finish ${L.climb.modules} more module to move up to ${L.climb.rank}.` : ''}`),
    bi(`${fe.name.mr} ${weekday(s.visit.date, 'mr')}ी ${s.visit.slot.mr} ${visitTime} ला भेटीला येणार आहेत.`, `${fe.name.en} visits on ${weekday(s.visit.date, 'en')} at ${visitTime}.`),
  ]

  /** Screen 1: the whole day, one line per screen. */
  const insights = [
    { step: 1, icon: <BrandIcon name="r2c9" size={26} />, label: bi('या महिन्याची प्रक्रिया', 'Processed this month'), value: `${s.monthKg.toLocaleString('en-IN')} ${kgU}`,
      note: t(bi(`+${more} किलो`, `+${more} kg`)) },
    { step: 2, icon: <span className={`grade-badge grade-${q.grade}`} style={{ width: 26, height: 26, fontSize: 14 }}>{q.grade}</span>, label: bi('गुणवत्ता श्रेणी', 'Quality grade'), value: t(GRADE_WORD[q.grade]),
      note: t(bi(`${q.sfgKg} किलो SFG`, `${q.sfgKg} kg SFG`)) },
    { step: 3, icon: <BrandIcon name="r2c1" size={26} />, label: bi('या महिन्याची कमाई (कपातीनंतर)', 'Earned this month (net)'), value: money(e.mtdNet), note: '' },
    { step: 4, icon: <Play size={20} />, label: bi('आजची रील', "Today's reel"), value: `+${L.reel.xp} XP`, note: t(bi(`#${L.me.rank} / ${L.me.rankOf}`, `#${L.me.rank} of ${L.me.rankOf}`)) },
    { step: 5, icon: <CalendarDays size={20} />, label: bi(`${fe.roleCode} भेट`, `${fe.roleCode} visit`), value: `${t(fe.short)} · ${weekday(s.visit.date, lang).slice(0, lang === 'mr' ? 10 : 3)} ${dayNum(s.visit.date)}`, note: visitTime },
  ]

  return (
    <main className="screen no-dock story" style={{ paddingBottom: 120 }}>
      <div className="pad" style={{ paddingTop: 12 }}>
        <div className="story-progress" aria-hidden="true">
          {Array.from({ length: STEPS }, (_, i) => (
            <i key={i}>
              <b key={`${i}-${step}`} style={i < step ? { width: '100%' } : i === step ? { width: '0%', animation: `story-fill ${STEP_SECONDS[i]}s linear forwards` } : { width: 0 }}
                onAnimationEnd={i === step ? next : undefined} />
            </i>
          ))}
        </div>
        <div className="row between" style={{ marginTop: 14 }}>
          <Monogram height={26} />
          <button type="button" className="ib" onClick={finish} aria-label={t(bi('बंद करा', 'Close'))}><X size={20} /></button>
        </div>
      </div>

      <section className="pad" style={{ marginTop: 14 }} aria-live="polite">
        {step === 0 && (
          <div className="greet v4">
            <div className="greet-top">
              <div className="greet-face"><Avatar i={member?.avatar ?? 4} size={78} /></div>
              <div className="greet-sun" aria-hidden="true"><Sun size={34} /></div>
            </div>
            <div className="greet-hello">{t(hello)},</div>
            <h1 className="greet-name">{t(name)}</h1>
            <p className="greet-msg">{t(bi('तुमच्या मेहनतीचं फळ दिसतंय! काम, गुणवत्ता, कमाई आणि शिकणं — आजची सगळी माहिती एका नजरेत.', 'Your hard work is showing. Here is your day at a glance: work, quality, earnings and learning.'))}</p>
            <div className="greet-date"><CalendarDays size={15} />{weekday(s.date, lang)}, {longDate(s.date, lang)}</div>
            <div className="insights" role="list" aria-label={t(bi('आजची माहिती', "Today's insights"))}>
              {insights.map((x) => (
                <button key={x.step} type="button" role="listitem" className="insight" onClick={() => setStep(x.step)}>
                  <span className="ic">{x.icon}</span>
                  <span className="grow"><small>{t(x.label)}</small><b>{x.value}</b></span>
                  <span className="note">{x.note}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <>
            <DryingScene />
            <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-grey)', marginTop: 14 }}>{t(bi('या महिन्यात तुम्ही वाळवले', 'This month you dried'))}</div>
            <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
              <span className="num" style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, letterSpacing: '-.04em' }}>{kgCount.toLocaleString('en-IN')}</span>
              <span style={{ fontSize: 28, fontWeight: 700 }}>{kgU}</span>
            </div>
            <div className="vs-bars" aria-hidden="true">
              <div><span>{t(bi(prevName.mr, prevName.en))}</span><i style={{ width: `${(s.previousMonthKg / Math.max(s.monthKg, s.previousMonthKg)) * 100}%` }} /><b className="num">{s.previousMonthKg.toLocaleString('en-IN')}</b></div>
              <div className="now"><span>{t(bi('हा महिना', 'This month'))}</span><i style={{ width: `${(s.monthKg / Math.max(s.monthKg, s.previousMonthKg)) * 100}%` }} /><b className="num">{s.monthKg.toLocaleString('en-IN')}</b></div>
            </div>
            <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
              <span className="chip chip-ok" style={{ height: 34, fontSize: 13.5 }}>{more >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}{t(bi(`${prevName.mr}पेक्षा ${Math.abs(more)} किलो ${more >= 0 ? 'जास्त' : 'कमी'}`, `${Math.abs(more)} kg ${more >= 0 ? 'more' : 'less'} than ${prevName.en}`))}</span>
              <span className="chip chip-plain" style={{ height: 34, fontSize: 13.5 }}><BrandIcon name="r2c9" size={22} />{t(bi(`${s.batches} बॅच`, `${s.batches} batches`))}</span>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-grey)' }}>{t(bi('तुमची गुणवत्ता', 'Your quality'))} · {shortDate(q.date, lang)}</div>
            <div className="tile faded row" style={{ marginTop: 12, padding: '18px 18px 26px', gap: 16, borderRadius: 26 }}>
              <BrandIcon name="r3c3" size={150} className="bg-icon" />
              <GradeBadge grade={q.grade} large />
              <div>
                <div className="s13 m">{t(bi('गुणवत्ता श्रेणी', 'Quality grade'))}</div>
                <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>{t(GRADE_WORD[q.grade])}</div>
                <div className="s12 m" style={{ opacity: 0.8 }}>{t(bi('A सर्वोत्तम · C कमी', 'A best · C lowest'))}</div>
              </div>
              <div className="strip" />
            </div>
            <div className="story-tiles">
              <div className="story-tile sfg-tile"><span className="lab"><BrandIcon name="r2c6" size={18} />{t(bi('SFG प्रमाण', 'SFG quantity'))}</span><b className="val num" style={{ fontSize: 26 }}>{q.sfgKg.toLocaleString('en-IN', { maximumFractionDigits: 1 })}<small> {kgU}</small></b><span className="mut s12">{t(bi(`${shortDate(q.date, 'mr')} ला रवाना`, `dispatched ${shortDate(q.date, 'en')}`))}</span></div>
              <div className="story-tile"><span className="lab"><BrandIcon name="r2c7" size={18} />{t(bi('एकूण बॅग', 'Total bags'))}</span><b className="val num" style={{ fontSize: 26 }}>{q.totalBags}</b></div>
              <div className="story-tile"><span className="lab"><Droplet size={16} />{t(bi('ओलावा', 'Moisture'))}</span><b className="val">{t(GRADE_WORD[q.moisture])}</b><GradeBadge grade={q.moisture} /></div>
              <div className="story-tile"><span className="lab"><Palette size={16} />{t(bi('रंग', 'Color'))}</span><b className="val">{t(GRADE_WORD[q.color])}</b><span className={`grade-badge grade-${q.color}`}>{q.color}</span></div>
              <div className="story-tile"><span className="lab"><Ruler size={16} />{t(bi('आकार', 'Size'))}</span><b className="val">{t(GRADE_WORD[q.size])}</b><GradeBadge grade={q.size} /></div>
            </div>
            <div className="mut s12" style={{ marginTop: 12 }}>{t(bi('ओलावा, रंग आणि आकार मिळून श्रेणी ठरते.', 'Moisture, colour and size together decide the grade.'))}</div>
          </>
        )}

        {step === 3 && (
          <>
            <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-grey)' }}>{t(bi('कपातीनंतर तुमची कमाई', 'Your earnings after deduction'))}</div>
            <div className="tile dark faded" style={{ marginTop: 12, padding: '18px 18px 22px', borderRadius: 26 }}>
              <BrandIcon name="r2c1" size={150} className="bg-icon" style={{ opacity: 0.2 }} />
              <div className="row between"><span style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-lime)' }}>{t(bi('या महिन्यात', 'This month'))} · MTD</span><span style={{ fontSize: 12, opacity: 0.75 }}>{t(mtdSpan)}</span></div>
              <div className="num" style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.05, marginTop: 10, letterSpacing: '-.03em' }}><Money value={e.mtdNet} /></div>
              <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>{mask(t(bi(`₹${e.mtdDeduction.toLocaleString('en-IN')} कपात वजा करून`, `after ₹${e.mtdDeduction.toLocaleString('en-IN')} deduction`)))}</div>
            </div>
            <div className="tile faded" style={{ marginTop: 10, padding: '16px 18px 20px', borderRadius: 26 }}>
              <BrandIcon name="r5c8" size={120} className="bg-icon" />
              <div className="row between"><b className="s14">{t(bi(`${e.year} मध्ये आतापर्यंत`, `So far in ${e.year}`))} · YTD</b><span className="s12 m">{t(bi(`1 जाने – ${shortDate(e.to, 'mr')}`, `1 Jan – ${shortDate(e.to, 'en')}`))}</span></div>
              <div className="num" style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.1, marginTop: 6 }}><Money value={e.ytdNet} /></div>
              <div className="s12 m" style={{ marginTop: 4, opacity: 0.8 }}>{mask(t(bi(`₹${e.ytdDeduction.toLocaleString('en-IN')} कपात वजा करून`, `after ₹${e.ytdDeduction.toLocaleString('en-IN')} deductions`)))}</div>
              <div className="strip" />
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <button type="button" className="shorts-hero" onClick={openReel} aria-label={t(bi(`रील पाहा, ${L.reel.xp} XP मिळवा`, `Watch a reel, earn ${L.reel.xp} XP`))}>
              <span className="shorts-stack" aria-hidden="true">
                <i className="c3" /><i className="c2" />
                <i className="c1" style={{ backgroundImage: `url(${illustration})` }}><span className="play"><Play size={20} strokeWidth={2.6} /></span><em>0:{String(L.reel.seconds).padStart(2, '0')}</em></i>
              </span>
              <span className="grow shorts-copy">
                <b>{t(bi(`रील पाहा, ${L.reel.xp} XP मिळवा`, `Watch a reel, earn ${L.reel.xp} XP`))}</b>
                <span className="s13">{t(L.reel.title)}</span>
                <span className="mod-line">{t(L.module.name)} · {t(bi(`${L.module.videos} पैकी ${L.module.watched} पाहिल्या`, `${L.module.watched} of ${L.module.videos} watched`))}</span>
                <span className="mod-segs" aria-hidden="true">{Array.from({ length: L.module.videos }, (_, i) => <i key={i} className={i < L.module.watched ? 'on' : i === L.module.watched ? 'next' : ''} />)}</span>
              </span>
              <span className="xp-coin">+{L.reel.xp}<small>XP</small></span>
            </button>

            <div className="week-streak">
              <div className="row between"><b className="s14 row gap6"><Flame size={16} />{t(bi(`सलग ${s.streak} दिवस`, `${s.streak}-day streak`))}</b><span className="mut s12">{t(bi('आज पाहिली की 7 दिवस!', 'Watch today to make it 7!'))}</span></div>
              <div className="wk-days">{L.week.map((on, i) => <span key={i} className={`${on ? 'on' : ''} ${i === L.week.length - 1 ? 'today' : ''}`}><i>{on ? <Flame size={15} /> : '+1'}</i><small>{days[i]}</small></span>)}</div>
            </div>

            <div className="row between" style={{ marginTop: 14 }}>
              <b className="s15">{t(bi('शिकण्यात टॉप 3', 'Top 3 in learning'))}</b>
              <span className="mut s12">{t(bi(`${L.modulesTotal} मॉड्यूल · प्रश्न गुण`, `${L.modulesTotal} modules · quiz score`))}</span>
            </div>
            <div className="learn-board">
              {L.top.map((p, i) => (
                <div key={p.id} className="lb-row">
                  <span className="medal" style={{ background: MEDAL[i] }}>{i + 1}</span>
                  <span className="face" style={{ width: 34, height: 34, fontSize: 12, background: 'var(--color-grey)' }}>{p.initials}</span>
                  <span className="grow"><b>{t(p.name)}</b><span className="lb-bar"><i style={{ width: `${(p.modulesDone / L.modulesTotal) * 100}%` }} /></span></span>
                  <span className="lb-fig"><b className="num">{p.modulesDone}/{L.modulesTotal}</b><small>{p.quizPct}%</small></span>
                </div>
              ))}
              <div className="lb-row me">
                <span className="medal me">#{L.me.rank}</span>
                <span className="face" style={{ width: 34, height: 34, fontSize: 12, background: 'var(--color-green-text)' }}>{L.me.initials}</span>
                <span className="grow"><b>{t(bi('तुम्ही', 'You'))}</b><span className="lb-bar"><i style={{ width: `${(L.me.modulesDone / L.modulesTotal) * 100}%` }} /></span></span>
                <span className="lb-fig"><b className="num">{L.me.modulesDone}/{L.modulesTotal}</b><small>{L.me.quizPct}%</small></span>
              </div>
            </div>
            {L.climb && <div className="climb"><TrendingUp size={18} /><span>{t(bi(`आणखी ${L.climb.modules} मॉड्यूल पूर्ण करा आणि #${L.climb.rank} वर या`, `Finish ${L.climb.modules} more module and move up to #${L.climb.rank}`))}</span></div>}
          </>
        )}

        {step === 5 && (
          <>
            <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--color-grey)' }}>{t(bi('भेटीचे नियोजन', 'Visit plan'))}</div>
            <div className="tile visit-card">
              <PersonFace p={fe} size={108} ring />
              <span className="role-badge">{fe.roleCode}</span>
              <div style={{ fontSize: 22, fontWeight: 700, marginTop: 10 }}>{t(fe.name)}</div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{t(fe.role)}</div>
              <div className="strip" />
            </div>
            <div className="visit-when">
              <span><CalendarDays size={20} /><b>{weekday(s.visit.date, lang)}, {shortDate(s.visit.date, lang)}</b></span>
              <span><Clock size={20} /><b>{t(s.visit.slot)} · {visitTime}</b></span>
            </div>
            <div className="s14 m" style={{ marginTop: 6 }}>{t(bi('तुमच्या केंद्रावर', 'At your centre'))}</div>
            <a href={tel(fe.phone)} className="btn btn-sec" style={{ marginTop: 14 }}><Phone size={20} />{t(bi('फोन करा', 'Call'))}</a>
          </>
        )}
      </section>

      <div className="story-band">
        {step > 0 && <button type="button" className="ib" style={{ border: 0, width: 46, height: 46 }} onClick={back} aria-label={t(bi('मागे', 'Back'))}><ChevronLeft size={22} /></button>}
        <ListenButton text={speech[step]} />
        <button type="button" className="story-next" onClick={next}>
          {step === 0 ? t(bi('चला पाहूया', "Let's see")) : step < STEPS - 1 ? t(bi('पुढे', 'Next')) : t(bi('सुरू करा', 'Start'))}
          <span style={{ fontWeight: 500, opacity: 0.75, fontSize: 13 }}>· {step + 1}/{STEPS}</span>
          <ChevronRight size={20} />
        </button>
      </div>
    </main>
  )
}
