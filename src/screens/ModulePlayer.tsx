import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Award, Check, ChevronDown, ChevronLeft, ChevronUp, Lightbulb, Lock, Pause, Play, RotateCcw, Volume2, VolumeX, X, Zap } from 'lucide-react'
import illustration from '@s4s/ui/assets/brand/illustration-woman-tray.jpg'
import { BrandIcon, Button, Splash, bi, useData, usePrefs } from '@s4s/ui'
import { api, type ModuleDetail, type QuizResult, type ShortVideo, type VideoLang } from '@/api'

const LANGS: { key: VideoLang; label: string; name: string }[] = [
  { key: 'mr', label: 'मराठी', name: 'Marathi' }, { key: 'hi', label: 'हिंदी', name: 'Hindi' }, { key: 'en', label: 'English', name: 'English' },
]
const VOICES: Record<VideoLang, string[]> = { mr: ['mr-IN', 'mr', 'hi-IN'], hi: ['hi-IN', 'hi'], en: ['en-IN', 'en-GB', 'en-US', 'en'] }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Reads a video's script aloud in the chosen language when the backend has no video file for it. */
function readAloud(text: string, vl: VideoLang): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return () => {}
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voice = VOICES[vl].map((w) => synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? VOICES[vl][0]
  u.rate = 0.92
  synth.speak(u)
  return () => synth.cancel()
}

type Phase = 'watch' | 'quiz' | 'result'

/**
 * A module (V4): its 9:16 short videos play one after another, Shorts-style (swipe up for the next, down for the one before),
 * each with its title and description and a Marathi / Hindi / English switch. After the last video comes the module-end screen,
 * then the quiz (one question at a time), then the result: how many were right and what to improve.
 * `?v=<video id>` opens at that video. `?fast=1` plays the stand-in videos 8× faster (demos and tests).
 */
export function ModulePlayer() {
  const { moduleId = '' } = useParams()
  const id = Number(moduleId)
  const { data: m, setData } = useData(() => api.learn.module(id), [id])
  const [phase, setPhase] = useState<Phase>('watch')
  const [startAt, setStartAt] = useState<string | null>(null)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [params] = useSearchParams()
  if (!m) return <Splash />
  if (m.status === 'lock') return <LockedModule m={m} />
  const again = (videoId?: string) => { setStartAt(videoId ?? m.videos[0].id); setResult(null); setPhase('watch') }
  if (phase === 'quiz') return <Quiz m={m} onBack={() => again(m.videos[m.videos.length - 1].id)} onDone={(r) => { setResult(r); setPhase('result'); void api.learn.module(id).then(setData) }} />
  if (phase === 'result' && result) return <Result m={m} r={result} onAgain={again} onRetry={() => { setResult(null); setPhase('quiz') }} />
  return <Feed key={startAt ?? 'start'} m={m} startAt={startAt ?? params.get('v')} speed={params.get('fast') ? 8 : 1}
    onWatched={(vid) => setData({ ...m, videos: m.videos.map((v) => (v.id === vid ? { ...v, done: true } : v)) })} onQuiz={() => setPhase('quiz')} />
}

/* ------------------------------------------------------------------ the swipeable feed */
function Feed({ m, startAt, speed, onWatched, onQuiz }: { m: ModuleDetail; startAt: string | null; speed: number; onWatched: (id: string) => void; onQuiz: () => void }) {
  const { t, lang } = usePrefs()
  const navigate = useNavigate()
  const feed = useRef<HTMLDivElement | null>(null)
  const videoEl = useRef<HTMLVideoElement | null>(null)
  const stopVoice = useRef<() => void>(() => {})
  const first = Math.max(0, m.videos.findIndex((v) => v.id === startAt))
  const [active, setActive] = useState(first)
  const [vl, setVl] = useState<VideoLang>(lang)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [time, setTime] = useState(0)
  const [gained, setGained] = useState(0)
  const [pop, setPop] = useState<number | null>(null)
  const n = m.videos.length
  const v: ShortVideo | undefined = m.videos[active]
  const file = v?.videoUrl?.[vl]

  const goTo = (i: number, smooth = true) => { const f = feed.current; if (f) f.scrollTo({ top: i * f.clientHeight, behavior: smooth ? 'smooth' : 'auto' }) }
  useEffect(() => { goTo(first, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopVoice.current(), [])
  // a new slide starts from 0 and plays on its own once she has pressed play the first time
  useEffect(() => { setTime(0); stopVoice.current(); setPlaying(started && active < n) }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  // the voice (or the real video) follows play / pause, the language and mute
  useEffect(() => {
    stopVoice.current()
    const el = videoEl.current
    if (!v || !playing) { el?.pause(); return }
    if (el) { el.muted = muted; void el.play().catch(() => {}); return }
    if (!muted) stopVoice.current = readAloud(v.script?.[vl] ?? v.title?.[vl] ?? '', vl)
  }, [playing, vl, muted, active]) // eslint-disable-line react-hooks/exhaustive-deps
  // stand-in clock when there is no video file
  useEffect(() => {
    if (!playing || !v || file) return
    const tick = setInterval(() => setTime((x) => Math.min(v.seconds, x + 0.25 * speed)), 250)
    return () => clearInterval(tick)
  }, [playing, v, file, speed])
  useEffect(() => { if (v && playing && time >= v.seconds) void finished() }, [time]) // eslint-disable-line react-hooks/exhaustive-deps

  const finished = async () => {
    if (!v) return
    setPlaying(false)
    if (!v.done) {
      const r = await api.learn.watched(v.id)
      onWatched(v.id)
      if (r.xpGained) { setGained((g) => g + r.xpGained); setPop(r.xpGained); setTimeout(() => setPop(null), 1600) }
    }
    setTimeout(() => goTo(active + 1), 900)
  }
  const toggle = () => { if (!v) return; if (!started) setStarted(true); if (time >= v.seconds) setTime(0); setPlaying(!playing) }
  const onScroll = () => { const f = feed.current; if (!f) return; const i = Math.round(f.scrollTop / f.clientHeight); if (i !== active) setActive(i) }
  const watched = m.videos.filter((x) => x.done).length

  return (
    <main className="shorts">
      <div className="shorts-feed" ref={feed} onScroll={onScroll} aria-label={t(m.name)}>
        {m.videos.map((x, i) => {
          const on = i === active
          return (
            <section key={x.id} className="short" aria-roledescription={t(bi('व्हिडिओ', 'video'))} aria-label={`${i + 1} / ${n} · ${x.title[vl]}`}>
              <div className="short-frame" onClick={on ? toggle : undefined}>
                {on && file
                  ? <video ref={videoEl} src={file} poster={x.posterUrl} playsInline preload="metadata" onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onEnded={() => void finished()} />
                  : <span className={`short-poster ${on && playing ? 'live' : ''}`} style={{ backgroundImage: `url(${x.posterUrl ?? illustration})` }} />}
                <span className="short-topic"><BrandIcon name={x.icon} size={26} /></span>
                {on && !playing && <span className="short-play" aria-hidden="true">{time >= x.seconds ? <RotateCcw size={34} /> : <Play size={38} strokeWidth={2.4} />}</span>}
                {on && playing && <span className="short-caption" lang={vl}>{x.script[vl]}</span>}
                <div className="short-info" onClick={(e) => e.stopPropagation()}>
                  <div className="row gap6">
                    <span className="si-chip">{t(bi(`व्हिडिओ ${i + 1} / ${n}`, `Video ${i + 1} of ${n}`))}</span>
                    <span className="si-chip">{on ? `${mmss(time)} / ` : ''}{mmss(x.seconds)}</span>
                    {x.done ? <span className="si-chip ok"><Check size={12} strokeWidth={3} />{t(bi('पाहिला', 'Watched'))}</span> : <span className="si-chip xp"><Zap size={12} />+{m.xpPerVideo} XP</span>}
                  </div>
                  <h2 lang={vl}>{x.title[vl]}</h2>
                  <p lang={vl}>{x.description[vl]}</p>
                  {i < n - 1 ? <span className="si-swipe"><ChevronUp size={16} />{t(bi('पुढच्या व्हिडिओसाठी वर सरकवा', 'Swipe up for the next video'))}</span>
                    : <span className="si-swipe"><ChevronUp size={16} />{t(bi('प्रश्नमंजूषेसाठी वर सरकवा', 'Swipe up for the quiz'))}</span>}
                </div>
                {on && <span className="short-bar"><i style={{ width: `${(time / x.seconds) * 100}%` }} /></span>}
              </div>
            </section>
          )
        })}
        <section className="short end" aria-label={t(bi('मॉड्यूल पूर्ण', 'Module end'))}>
          <div className="end-card">
            <span className="end-ring"><Check size={40} strokeWidth={3} /></span>
            <h2>{watched === n ? t(bi('सर्व व्हिडिओ पाहिले!', 'All videos watched!')) : t(bi('मॉड्यूलचा शेवट', 'End of the module'))}</h2>
            <p className="end-sub">{t(m.name)} · {t(bi(`${n} पैकी ${watched} व्हिडिओ पाहिले`, `${watched} of ${n} videos watched`))}</p>
            <div className="end-dots" aria-hidden="true">{m.videos.map((x) => <i key={x.id} className={x.done ? 'on' : ''} />)}</div>
            {gained > 0 && <span className="end-xp"><Zap size={16} />+{gained} XP {t(bi('मिळाले', 'earned'))}</span>}
            <div className="end-quiz">
              <b>{t(bi('आता छोटी प्रश्नमंजूषा', 'Now a short quiz'))}</b>
              <span>{t(bi(`${m.quiz.length} प्रश्न · प्रत्येक बरोबर उत्तराला +${m.xpPerRight} XP`, `${m.quiz.length} questions · +${m.xpPerRight} XP for each right answer`))}</span>
            </div>
            {watched < n && <span className="end-note">{t(bi(`${n - watched} व्हिडिओ अजून बाकी आहेत. आधी पाहिले तर उत्तरे सोपी जातील.`, `${n - watched} video${n - watched > 1 ? 's are' : ' is'} still left. Watching first makes the quiz easier.`))}</span>}
            <Button full style={{ height: 54, marginTop: 14 }} className="end-start" onClick={() => { stopVoice.current(); onQuiz() }}>{t(bi('प्रश्नमंजूषा सुरू करा', 'Start the quiz'))}<ChevronUp size={18} style={{ transform: 'rotate(90deg)' }} /></Button>
            <button type="button" className="end-again" onClick={() => goTo(0)}><RotateCcw size={16} />{t(bi('व्हिडिओ पुन्हा पाहा', 'Watch the videos again'))}</button>
          </div>
        </section>
      </div>

      <header className="shorts-top">
        <div className="row between">
          <button type="button" className="st-btn" onClick={() => { stopVoice.current(); navigate('/learn') }} aria-label={t(bi('बंद करा', 'Close'))}><X size={20} /></button>
          <div className="lang-switch-v" role="radiogroup" aria-label={t(bi('व्हिडिओची भाषा', 'Video language'))}>
            {LANGS.map((l) => <button key={l.key} type="button" role="radio" aria-checked={vl === l.key} aria-label={l.name} onClick={() => setVl(l.key)}>{l.label}</button>)}
          </div>
        </div>
        <div className="st-segs" aria-hidden="true">
          {m.videos.map((x, i) => <i key={x.id}><b style={{ width: i < active || x.done ? '100%' : i === active ? `${(time / x.seconds) * 100}%` : 0 }} /></i>)}
        </div>
        <div className="st-title"><BrandIcon name={m.icon} size={18} />{t(m.name)}<span>· {Math.min(active + 1, n)}/{n}</span></div>
      </header>

      {active < n && (
        <div className="shorts-rail">
          <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={muted ? t(bi('आवाज चालू', 'Sound on')) : t(bi('आवाज बंद', 'Mute'))}>{muted ? <VolumeX size={22} /> : <Volume2 size={22} />}</button>
          <button type="button" onClick={toggle} aria-label={playing ? t(bi('थांबवा', 'Pause')) : t(bi('चालू करा', 'Play'))}>{playing ? <Pause size={22} /> : <Play size={22} />}</button>
          <button type="button" onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} aria-label={t(bi('मागचा व्हिडिओ', 'Previous video'))}><ChevronUp size={22} /></button>
          <button type="button" onClick={() => goTo(active + 1)} aria-label={t(bi('पुढचा व्हिडिओ', 'Next video'))}><ChevronDown size={22} /></button>
        </div>
      )}
      {pop != null && <span className="xp-pop" role="status"><Zap size={16} />+{pop} XP</span>}
    </main>
  )
}

/* ------------------------------------------------------------------ quiz: one question at a time */
function Quiz({ m, onBack, onDone }: { m: ModuleDetail; onBack: () => void; onDone: (r: QuizResult) => void }) {
  const { t } = usePrefs()
  const navigate = useNavigate()
  const [k, setK] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const q = m.quiz[k]
  const last = k === m.quiz.length - 1
  const chosen = answers[q.id]
  const pictures = q.options.every((o) => o.icon)
  const next = async () => {
    if (!chosen) return
    if (!last) { setK(k + 1); return }
    setSending(true)
    try { onDone(await api.learn.submitQuiz(m.id, answers)) } finally { setSending(false) }
  }

  return (
    <main className="screen no-dock quiz-screen" style={{ paddingBottom: 120 }}>
      <div className="pad row between" style={{ paddingTop: 12 }}>
        <button type="button" className="ib" onClick={() => (k > 0 ? setK(k - 1) : onBack())} aria-label={t(bi('मागे', 'Back'))}><ChevronLeft size={20} /></button>
        <span className="quiz-name"><BrandIcon name={m.icon} size={20} />{t(bi('प्रश्नमंजूषा', 'Quiz'))} · {t(m.name)}</span>
        <button type="button" className="ib" onClick={() => navigate('/learn')} aria-label={t(bi('बंद करा', 'Close'))}><X size={20} /></button>
      </div>
      <div className="pad" style={{ marginTop: 14 }}>
        <div className="quiz-segs" aria-hidden="true">{m.quiz.map((x, i) => <i key={x.id} className={i < k ? 'done' : i === k ? 'now' : ''} />)}</div>
        <div className="mut s13 b" style={{ marginTop: 10 }}>{t(bi(`प्रश्न ${k + 1} / ${m.quiz.length}`, `Question ${k + 1} of ${m.quiz.length}`))}</div>
        <h1 className="quiz-q">{t(q.question)}</h1>
        <div className="mut s12">{pictures ? t(bi('एक चित्र निवडा', 'Pick one picture')) : t(bi('एक उत्तर निवडा', 'Pick one answer'))}</div>
      </div>
      <div className="pad" style={{ marginTop: 14 }}>
        {pictures ? (
          <div className="quiz-pics" role="radiogroup" aria-label={t(q.question)}>
            {q.options.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={chosen === o.id} className="quiz-pic" onClick={() => setAnswers({ ...answers, [q.id]: o.id })}>
                <span className="qp-img">{o.icon && <BrandIcon name={o.icon} size={58} style={o.ban ? { opacity: 0.45 } : undefined} />}{o.ban && <X className="qp-ban" size={40} strokeWidth={2.4} />}</span>
                <b>{t(o.label)}</b>
                {chosen === o.id && <span className="qp-tick"><Check size={14} strokeWidth={3.2} /></span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="quiz-list" role="radiogroup" aria-label={t(q.question)}>
            {q.options.map((o, i) => (
              <button key={o.id} type="button" role="radio" aria-checked={chosen === o.id} className="quiz-opt" onClick={() => setAnswers({ ...answers, [q.id]: o.id })}>
                <span className="qo-letter">{String.fromCharCode(65 + i)}</span><span className="grow" style={{ textAlign: 'left' }}>{t(o.label)}</span>
                <span className="radio" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="footer-bar">
        <Button full style={{ height: 56, fontSize: 17 }} disabled={!chosen || sending} onClick={() => void next()}>
          {sending ? t(bi('तपासत आहे…', 'Checking…')) : last ? t(bi('उत्तरे पाठवा', 'Submit answers')) : t(bi('पुढचा प्रश्न', 'Next question'))}
        </Button>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ result: score, answers, what to improve */
function Result({ m, r, onAgain, onRetry }: { m: ModuleDetail; r: QuizResult; onAgain: (videoId?: string) => void; onRetry: () => void }) {
  const { t } = usePrefs()
  const navigate = useNavigate()
  const pct = Math.round((r.right / r.total) * 100)
  const wrong = r.review.filter((x) => !x.correct)
  const left = m.videos.filter((v) => !v.done).length
  const C = 2 * Math.PI * 52
  const optLabel = (qid: string, oid: string) => { const o = m.quiz.find((x) => x.id === qid)?.options.find((x) => x.id === oid); return o ? t(o.label) : '—' }

  return (
    <main className="screen no-dock quiz-result" style={{ paddingBottom: 150 }}>
      <div className="pad row between" style={{ paddingTop: 12 }}>
        <span className="quiz-name"><BrandIcon name={m.icon} size={20} />{t(m.name)}</span>
        <button type="button" className="ib" onClick={() => navigate('/learn')} aria-label={t(bi('बंद करा', 'Close'))}><X size={20} /></button>
      </div>
      <section className="pad center" style={{ marginTop: 10 }} aria-live="polite">
        <div className={`score-ring ${r.passed ? 'pass' : 'try'}`}>
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" /><circle cx="60" cy="60" r="52" className="arc" style={{ strokeDasharray: `${(pct / 100) * C} ${C}` }} /></svg>
          <span><b className="num">{r.right}<small>/{r.total}</small></b><em>{t(bi('बरोबर', 'right'))}</em></span>
        </div>
        <h1 className="result-h">{r.right === r.total ? t(bi('सर्व उत्तरे बरोबर!', 'All answers right!')) : r.passed ? (left ? t(bi('छान! प्रश्नमंजूषा पास', 'Well done! Quiz passed')) : t(bi('छान! मॉड्यूल पूर्ण', 'Well done! Module complete'))) : t(bi('थोडेच बाकी!', 'Almost there!'))}</h1>
        <p className="s14 m" style={{ margin: '4px 0 0' }}>{r.passed
          ? t(left ? bi(`${r.total} पैकी ${r.right} बरोबर. मॉड्यूल पूर्ण करण्यासाठी उरलेले ${left} व्हिडिओ पाहा.`, `${r.right} of ${r.total} right. Watch the ${left} video${left > 1 ? 's' : ''} left to complete the module.`)
            : bi(`${r.total} पैकी ${r.right} बरोबर (${pct}%).`, `${r.right} of ${r.total} right (${pct}%).`))
          : t(bi(`${r.total} पैकी ${r.right} बरोबर. मॉड्यूल पूर्ण करण्यासाठी ${m.passPct}% हवे.`, `${r.right} of ${r.total} right. You need ${m.passPct}% to complete the module.`))}</p>
        <div className="row wrap" style={{ gap: 8, justifyContent: 'center', marginTop: 12 }}>
          {r.xpGained > 0 && <span className="chip chip-ok" style={{ height: 34 }}><Zap size={15} />+{r.xpGained} XP</span>}
          {r.badge && <span className="chip result-badge" style={{ height: 34 }}><Award size={16} />{t(bi('बॅज मिळाला', 'Badge earned'))}: {t(r.badge.name)}</span>}
        </div>
      </section>

      <section className="pad" style={{ marginTop: 18 }}>
        <b className="s16">{t(bi('तुमची उत्तरे', 'Your answers'))}</b>
        <div className="review">
          {r.review.map((x, i) => {
            const q = m.quiz.find((y) => y.id === x.questionId)
            return (
              <div key={x.questionId} className={`rv-row ${x.correct ? 'ok' : 'no'}`}>
                <span className="rv-mark">{x.correct ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}</span>
                <span className="grow"><b>{i + 1}. {q ? t(q.question) : ''}</b>
                  <small>{x.correct ? t(bi(`तुमचे उत्तर: ${optLabel(x.questionId, x.chosen)}`, `Your answer: ${optLabel(x.questionId, x.chosen)}`))
                    : t(bi(`तुमचे: ${optLabel(x.questionId, x.chosen)} · बरोबर: ${optLabel(x.questionId, x.rightId)}`, `Yours: ${optLabel(x.questionId, x.chosen)} · Right: ${optLabel(x.questionId, x.rightId)}`))}</small></span>
              </div>
            )
          })}
        </div>
      </section>

      {wrong.length > 0 && (
        <section className="pad" style={{ marginTop: 18 }}>
          <b className="s16">{t(bi('काय सुधारायचे', 'What to improve'))}</b>
          <div className="col gap8" style={{ marginTop: 8 }}>
            {wrong.map((x) => {
              const vid = m.videos.find((v) => v.id === x.videoId)
              return (
                <div key={x.questionId} className="improve-card">
                  <span className="ic"><Lightbulb size={16} /></span>
                  <div className="grow">
                    <b>{x.tip ? t(x.tip) : ''}</b>
                    {vid && <button type="button" className="link-btn" onClick={() => onAgain(vid.id)}><Play size={15} />{t(bi('पुन्हा पाहा', 'Watch again'))}: {t(bi(vid.title.mr, vid.title.en))}</button>}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <div className="footer-bar col gap8">
        {r.passed && r.nextModuleId
          ? <Button full style={{ height: 54 }} onClick={() => navigate(`/learn/module/${r.nextModuleId}`)}>{t(bi('पुढचे मॉड्यूल', 'Next module'))}</Button>
          : !r.passed ? <Button full style={{ height: 54 }} onClick={onRetry}><RotateCcw size={18} />{t(bi('पुन्हा प्रयत्न करा', 'Try the quiz again'))}</Button> : null}
        <div className="row gap8">
          {r.passed && r.right < r.total && <Button kind="sec" style={{ flex: 1, height: 48 }} onClick={onRetry}><RotateCcw size={17} />{t(bi('पुन्हा', 'Retry'))}</Button>}
          <Button kind="sec" style={{ flex: 1, height: 48 }} onClick={() => navigate('/learn')}>{t(bi('मॉड्यूल यादी', 'All modules'))}</Button>
        </div>
      </div>
    </main>
  )
}

function LockedModule({ m }: { m: ModuleDetail }): ReactNode {
  const { t } = usePrefs()
  const navigate = useNavigate()
  return (
    <main className="screen no-dock center" style={{ paddingTop: 120 }}>
      <span className="end-ring locked"><Lock size={34} /></span>
      <h1 className="result-h" style={{ marginTop: 16 }}>{t(m.name)}</h1>
      <p className="s14 m pad">{t(bi('आधीचे मॉड्यूल पूर्ण केल्यावर हे मॉड्यूल उघडेल.', 'This module opens after you finish the one before it.'))}</p>
      <div className="pad" style={{ marginTop: 16 }}><Button full onClick={() => navigate('/learn')}>{t(bi('मॉड्यूल यादी', 'All modules'))}</Button></div>
    </main>
  )
}
