import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Camera, Check, Mic, Play, Send, Square, Video } from 'lucide-react'
import { BackButton, Button, Chip, FooterBar, TitleBand, bi, usePrefs } from '@s4s/ui'
import { api, type MaintenanceIssue } from '@/api'
import { ISSUE_NAME, MACHINES, issuesLabel, machineOf } from '@/lib/crops'

/** दाखवा आणि सांगा (maintenance issue): photo / video, hold-to-speak voice note (no typing), then two pictures for urgency. */
export function Report() {
  const [params] = useSearchParams()
  const issues = (params.get('issues') ?? '').split(',').filter((p): p is MaintenanceIssue => p in ISSUE_NAME)
  const details = params.get('details') ?? ''
  const { t, lang, toast } = usePrefs()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState<File[]>([])
  const [video, setVideo] = useState<File | null>(null)
  const [urgency, setUrgency] = useState<'stopped' | 'working' | null>(null)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [voice, setVoice] = useState<Blob | null>(null)
  const [sending, setSending] = useState(false)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const tick = useRef<ReturnType<typeof setInterval> | null>(null)
  const photoUrl = useMemo(() => (photos[0] ? URL.createObjectURL(photos[0]) : null), [photos])

  useEffect(() => () => { if (tick.current) clearInterval(tick.current) }, [])

  const startRec = async () => {
    if (recording) return
    setRecording(true); started.current = Date.now(); setSeconds(0)
    tick.current = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 250)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => chunks.current.push(e.data)
      mr.onstop = () => { setVoice(new Blob(chunks.current, { type: mr.mimeType })); stream.getTracks().forEach((x) => x.stop()) }
      mr.start(); recorder.current = mr
    } catch { recorder.current = null /* no microphone permission: keep the timer so the flow still works */ }
  }
  const stopRec = () => {
    if (!recording) return
    setRecording(false)
    if (tick.current) clearInterval(tick.current)
    setSeconds(Math.max(1, Math.round((Date.now() - started.current) / 1000)))
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }
  const addFiles = (files: FileList | null, kind: 'photo' | 'video') => {
    if (!files?.length) return
    if (kind === 'photo') setPhotos((p) => [...p, ...Array.from(files)].slice(0, 4))
    else setVideo(files[0])
  }
  const send = async () => {
    if (!urgency || sending || !issues.length) return
    setSending(true)
    try {
      const tk = await api.help.raise({ issues, details: details || undefined, urgency, photos, video: video ?? undefined, voice: voice ?? undefined, voiceSeconds: seconds })
      toast(t(bi(`समस्या नोंदवली · ${tk.id}`, `Issue sent · ${tk.id}`)))
      navigate(`/help/complaints?open=${tk.id}`, { replace: true })
    } catch {
      toast(t(bi('सिग्नल नाही. जपून ठेवले, नंतर पाठवू.', "No signal. We kept it and will send it later.")))
      setSending(false)
    }
  }
  const mmss = `0:${String(seconds).padStart(2, '0')}`

  return (
    <main className="screen no-dock" style={{ paddingBottom: 130 }}>
      <TitleBand title={bi('दाखवा आणि सांगा', 'Show and tell')} sub={bi(`${issuesLabel(issues, 'mr')} · दाखवा आणि सांगा`, `${issuesLabel(issues, 'en')} · show us and tell us`)} left={<BackButton to={`/help/maintenance?${params.toString()}`} />} />
      <div className="pad" style={{ marginTop: 14 }}>
        <div className="card" style={{ borderRadius: 20, padding: '10px 12px' }}>
          <div className="row between"><b className="s13">{t(bi(`देखभाल समस्या (${issues.length})`, `Maintenance issues (${issues.length})`))}</b>
            <button type="button" className="link-btn s12" onClick={() => navigate(`/help/maintenance?${params.toString()}`)}>{t(bi('बदला', 'Change'))}</button></div>
          <div className="row gap6 wrap" style={{ marginTop: 6 }}>{issues.map((p) => <Chip key={p} kind="plain" icon={false}>{t(MACHINES[machineOf(p)].name)} · {t(ISSUE_NAME[p])}</Chip>)}</div>
          {details && <div className="s13 m" style={{ marginTop: 8 }}>“{details}”</div>}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 10 }}>
        <label className="tile" style={{ height: 150, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-green)', cursor: 'pointer', background: photoUrl ? `center/cover url(${photoUrl})` : undefined }}>
          <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files, 'photo')} />
          {!photoUrl && <span style={{ textAlign: 'center' }}><Camera size={56} strokeWidth={1.4} style={{ margin: '0 auto' }} /><span className="lbl" style={{ display: 'block', color: 'var(--color-charcoal)', marginTop: 6 }}>{t(bi('फोटो काढा', 'Take a photo'))}</span></span>}
          {photos.length > 0 && <Chip style={{ position: 'absolute', left: 10, bottom: 10, background: '#fff' }}>{t(bi(`${photos.length} फोटो`, `${photos.length} photo${photos.length > 1 ? 's' : ''}`))}</Chip>}
        </label>
        <div className="col gap10">
          <label className="add-media"><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files, 'photo')} /><Camera size={20} />{t(bi('आणखी फोटो', 'More photos'))}</label>
          <label className="add-media"><input type="file" accept="video/*" capture="environment" hidden onChange={(e) => addFiles(e.target.files, 'video')} />{video ? <Check size={20} /> : <Video size={20} />}{video ? t(bi('व्हिडिओ जोडला', 'Video added')) : t(bi('व्हिडिओ', 'Video'))}</label>
        </div>
      </div>

      <div className="pad center" style={{ marginTop: 18 }}>
        <div style={{ width: 126, height: 126, borderRadius: 63, margin: '0 auto', background: 'var(--color-sage)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button type="button" className={`mic ${recording ? 'rec' : ''}`} aria-label={t(bi('दाबून धरा आणि बोला', 'Hold and speak'))} aria-pressed={recording}
            onPointerDown={(e) => { e.preventDefault(); void startRec() }} onPointerUp={stopRec} onPointerLeave={stopRec} onPointerCancel={stopRec}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); void startRec() } }} onKeyUp={stopRec}>
            {recording ? <Square size={36} fill="currentColor" /> : <Mic size={42} strokeWidth={2.4} />}
          </button>
        </div>
        <div className="s16 b" style={{ marginTop: 10 }}>{recording ? t(bi(`ऐकत आहे… ${mmss}`, `Listening… ${mmss}`)) : t(bi('दाबून धरा आणि बोला', 'Hold and speak'))}</div>
        <div className="row gap8" style={{ justifyContent: 'center', marginTop: 8, minHeight: 28 }}>
          {seconds > 0 && !recording && <Chip>{t(bi('आवाज नोंदवला', 'Voice note saved'))} · {mmss}</Chip>}
          {voice && !recording && <button type="button" className="chip chip-plain" onClick={() => void new Audio(URL.createObjectURL(voice)).play()}><Play size={14} />{t(bi('ऐका', 'Listen'))}</button>}
          {seconds === 0 && !recording && <span className="lbl">{t(bi('लिहायची गरज नाही', 'No typing needed'))}</span>}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 16 }}>
        <b className="s16">{t(bi('काम चालू आहे का?', 'Can you still work?'))}</b>
        <div className="row" style={{ gap: 10, marginTop: 8 }} role="radiogroup">
          {(['stopped', 'working'] as const).map((u) => (
            <button key={u} type="button" role="radio" aria-checked={urgency === u} aria-pressed={urgency === u} className={`urgency ${u}`} onClick={() => setUrgency(u)}>
              <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true">
                <rect x="8" y="12" width="42" height="30" rx="6" fill="#DBEDE8" stroke="#6AA64A" strokeWidth="2.6" />
                <line x1="16" y1="22" x2="42" y2="22" stroke="#6AA64A" strokeWidth="2.2" /><line x1="16" y1="31" x2="42" y2="31" stroke="#6AA64A" strokeWidth="2.2" />
                {u === 'stopped'
                  ? <><circle cx="50" cy="14" r="11" fill="#B3261E" /><rect x="44" y="12" width="12" height="4" rx="2" fill="#fff" /></>
                  : <><circle cx="50" cy="14" r="11" fill="#336826" /><path d="M45 14l4 4l6 -7" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></>}
              </svg>
              <b>{u === 'stopped' ? t(bi('काम बंद पडले', 'Work has stopped')) : t(bi('काम चालू आहे', 'I can still work'))}</b>
              <small>{u === 'stopped' ? (lang === 'mr' ? 'Work has stopped' : 'काम बंद पडले') : (lang === 'mr' ? 'I can still work' : 'काम चालू आहे')}</small>
            </button>
          ))}
        </div>
      </div>

      <FooterBar>
        <Button full style={{ height: 56, fontSize: 17 }} disabled={!urgency || sending} onClick={() => void send()}>
          <Send size={20} />{sending ? t(bi('पाठवत आहे…', 'Sending…')) : urgency ? t(bi('समस्या पाठवा', 'Send issue')) : t(bi('काम चालू आहे का ते निवडा', 'Choose if you can still work'))}
        </Button>
        <div className="lbl center" style={{ marginTop: 6 }}>{t(bi('सिग्नल नसेल तर जपून ठेवू आणि नंतर पाठवू.', "No signal? We'll keep it and send it later."))}</div>
      </FooterBar>
    </main>
  )
}
