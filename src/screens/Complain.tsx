import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Check, Lock, Mic, Play, Send, Square, X } from 'lucide-react'
import { BackButton, Button, FooterBar, TitleBand, bi, useData, usePrefs } from '@s4s/ui'
import { api, type ComplaintType } from '@/api'
import { COMPLAINT_TYPES } from '@/lib/crops'
import { useVoiceNote } from '@/lib/voice'
import { PersonFace } from '@/components/PersonFace'

/**
 * तक्रार करा · Raise a complaint (V3, HP-2 + section 9): about her FE, FC or CM.
 * 1 who → 2 what happened (one type; "Other" asks for a line) → 3 tell us (type or hold to speak) → send.
 * It goes to the S4S office, not to the person, and then shows in Track a complaint.
 */
export function Complain() {
  const { t, toast } = usePrefs()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { data: team } = useData(() => api.team(), [])
  const [who, setWho] = useState<string | null>(params.get('about'))
  const [types, setTypes] = useState<ComplaintType[]>([])
  const toggleType = (k: ComplaintType) => setTypes((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))
  const [other, setOther] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const v = useVoiceNote()

  const person = team?.people.find((p) => p.id === who)
  const told = text.trim().length > 0 || v.seconds > 0
  const hasOther = types.includes('other')
  const ready = !!who && types.length > 0 && (!hasOther || other.trim().length > 0)
  const hint = !who ? bi('कोणाबद्दल ते निवडा', 'Choose who it is about') : !types.length ? bi('काय झाले ते निवडा', 'Choose what happened')
    : hasOther && !other.trim() ? bi('"इतर" थोडक्यात लिहा', 'Write a line for "Other"') : null

  const send = async () => {
    if (!ready || sending || !who || !types.length) return
    setSending(true)
    try {
      const body = hasOther ? [other.trim(), text.trim()].filter(Boolean).join(' — ') : text.trim()
      const personLabel = person ? `${person.name.en} (${person.roleCode})` : who
      const c = await api.help.complain({ personId: who, personName: personLabel, type: types.join(', ') as ComplaintType, text: body || undefined, voice: v.voice ?? undefined, voiceSeconds: v.seconds } as Parameters<typeof api.help.complain>[0])
      toast(t(bi(`तक्रार नोंदवली · ${c.id}`, `Complaint sent · ${c.id}`)))
      navigate(`/help/complaints?open=${c.id}`, { replace: true })
    } catch {
      toast(t(bi('सिग्नल नाही. जपून ठेवले, नंतर पाठवू.', 'No signal. We kept it and will send it later.')))
      setSending(false)
    }
  }

  return (
    <main className="screen no-dock" style={{ paddingBottom: 130 }}>
      <TitleBand title={bi('तक्रार करा', 'Raise a complaint')} sub={bi('तुमच्या FE, FC किंवा CM बद्दल', 'About your FE, FC or CM')} left={<BackButton to="/help" />} />

      <div className="pad" style={{ marginTop: 16 }}>
        <b className="s14">{t(bi('1. कोणाबद्दल?', '1. Who is it about?'))}</b>
        <div className="who-grid" role="radiogroup" aria-label={t(bi('कोणाबद्दल', 'Who'))}>
          {team?.people.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={who === p.id} className="who" onClick={() => setWho(p.id)}>
              {who === p.id && <span className="tick"><Check size={14} strokeWidth={3.4} /></span>}
              <PersonFace p={p} size={50} />
              <span className="role-code">{p.roleCode}</span>
              <b>{t(p.short)}</b>
            </button>
          )) ?? <div className="skeleton" style={{ height: 120, gridColumn: '1 / -1' }} />}
        </div>
        {person && <div className="mut s12" style={{ marginTop: 6 }}>{t(person.name)} · {t(person.role)}</div>}
      </div>

      <div className="pad" style={{ marginTop: 18 }}>
        <b className="s14">{t(bi('2. काय झाले?', '2. What happened?'))}</b>
        <div className="type-list" role="group" aria-label={t(bi('तक्रारीचा प्रकार', 'Complaint type'))}>
          {COMPLAINT_TYPES.map((c) => (
            <button key={c.key} type="button" aria-pressed={types.includes(c.key)} aria-checked={types.includes(c.key)} className="type-row" onClick={() => toggleType(c.key)}>
              <span className="radio" aria-hidden="true" /><span className="grow" style={{ textAlign: 'left' }}>{t(c.name)}</span>
            </button>
          ))}
        </div>
        {hasOther && (
          <input className="type-other" value={other} onChange={(e) => setOther(e.target.value)} maxLength={80} autoFocus
            placeholder={t(bi('थोडक्यात लिहा, उदा. नमुना बॅग परत दिली नाही', 'Say it in a few words, e.g. sample bags not returned'))} aria-label={t(bi('इतर', 'Other'))} />
        )}
      </div>

      <div className="pad" style={{ marginTop: 18 }}>
        <b className="s14">{t(bi('3. सविस्तर सांगा', '3. Tell us more'))}</b>
        <div className="details-box" style={{ marginTop: 8 }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder={t(bi('काय, केव्हा आणि कुठे घडले ते लिहा…', 'What happened, when and where…'))} aria-label={t(bi('तक्रार', 'Complaint'))} />
        </div>
        <div className="voice-row">
          <button type="button" className={`mic sm ${v.recording ? 'rec' : ''}`} aria-label={t(bi('दाबून धरा आणि बोला', 'Hold and speak'))} aria-pressed={v.recording}
            onPointerDown={(e) => { e.preventDefault(); void v.start() }} onPointerUp={v.stop} onPointerLeave={v.stop} onPointerCancel={v.stop}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); void v.start() } }} onKeyUp={v.stop}>
            {v.recording ? <Square size={22} fill="currentColor" /> : <Mic size={26} strokeWidth={2.4} />}
          </button>
          <div className="grow">
            <b className="s14">{v.recording ? t(bi(`ऐकत आहे… ${v.mmss}`, `Listening… ${v.mmss}`)) : v.seconds > 0 ? t(bi(`आवाज नोंदवला · ${v.mmss}`, `Voice note saved · ${v.mmss}`)) : t(bi('किंवा दाबून धरा आणि बोला', 'Or hold and speak'))}</b>
            <div className="mut s12">{t(bi('लिहायची गरज नाही', 'No typing needed'))}</div>
          </div>
          {v.voice && !v.recording && <button type="button" className="ib" aria-label={t(bi('ऐका', 'Listen'))} onClick={() => void new Audio(URL.createObjectURL(v.voice!)).play()}><Play size={18} /></button>}
          {v.seconds > 0 && !v.recording && <button type="button" className="ib" aria-label={t(bi('काढा', 'Remove'))} onClick={v.clear}><X size={18} /></button>}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 14 }}>
        <div className="note rec" style={{ fontSize: 12 }}><Lock size={16} /><span>{t(bi('तक्रार S4S ऑफिसकडे जाते, त्या व्यक्तीला दाखवली जात नाही.', 'Your complaint goes to the S4S office. It is not shown to that person.'))}</span></div>
      </div>

      <FooterBar>
        <Button full style={{ height: 56, fontSize: 17 }} disabled={!ready || sending} onClick={() => void send()}>
          <Send size={20} />{sending ? t(bi('पाठवत आहे…', 'Sending…')) : hint ? t(hint) : t(bi('तक्रार पाठवा', 'Send complaint'))}
        </Button>
      </FooterBar>
    </main>
  )
}
