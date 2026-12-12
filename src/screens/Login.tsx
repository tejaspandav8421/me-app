import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, ChevronLeft, Phone, ShieldCheck } from 'lucide-react'
import { Button, LangSwitch, Monogram, Note, bi, usePrefs } from '@s4s/ui'
import illustration from '@s4s/ui/assets/brand/illustration-woman-tray.jpg'
import { api, ApiError, usingMock } from '@/api'
import { markStorySeen, useSession } from '@/lib/session'

/** Registered mobile number → 6-digit OTP. Accounts are created by her S4S team, never here. */
export function Login() {
  const { t } = usePrefs()
  const { signIn } = useSession()
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [devCode, setDevCode] = useState<string | undefined>()
  const [resendIn, setResendIn] = useState(0)
  const boxes = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (resendIn <= 0) return
    const id = setTimeout(() => setResendIn(resendIn - 1), 1000)
    return () => clearTimeout(id)
  }, [resendIn])

  const digits = phone.replace(/\D/g, '')
  const fail = (e: unknown) => setError(e instanceof ApiError && e.userMessage ? t(e.userMessage) : t(bi('काहीतरी चुकले. पुन्हा प्रयत्न करा.', 'Something went wrong. Please try again.')))

  const send = async () => {
    if (digits.length !== 10 || busy) return
    setBusy(true); setError(null)
    try { const r = await api.auth.requestOtp(digits); setDevCode(r.devCode); setStep('otp'); setResendIn(30); setTimeout(() => boxes.current[0]?.focus(), 50) } catch (e) { fail(e) } finally { setBusy(false) }
  }
  const verify = async (c = code.join('')) => {
    if (c.length !== 6 || busy) return
    setBusy(true); setError(null)
    try {
      const s = await api.auth.verifyOtp(digits, c)
      signIn(s)
      if (s.member.status === 'onboarding') navigate('/application', { replace: true })
      else { markStorySeen(''); navigate('/story', { replace: true }) }
    } catch (e) { fail(e); setCode(['', '', '', '', '', '']); boxes.current[0]?.focus() } finally { setBusy(false) }
  }
  const setDigit = (i: number, v: string) => {
    const d = v.replace(/\D/g, '')
    if (d.length > 1) { // pasted or autofilled the whole code
      const all = d.slice(0, 6).split('')
      const next = [...code]; all.forEach((x, k) => { if (i + k < 6) next[i + k] = x })
      setCode(next); boxes.current[Math.min(5, i + all.length)]?.focus()
      if (next.every(Boolean)) void verify(next.join(''))
      return
    }
    const next = [...code]; next[i] = d; setCode(next)
    if (d && i < 5) boxes.current[i + 1]?.focus()
    if (next.every(Boolean)) void verify(next.join(''))
  }

  return (
    <main className="screen no-dock">
      <header className="title-band" style={{ paddingBottom: 18 }}>
        <span style={{ background: '#fff', borderRadius: 12, padding: '6px 10px' }}><Monogram height={22} /></span>
        <LangSwitch />
      </header>
      <img src={illustration} alt="" style={{ width: '70%', margin: '18px auto 0', mixBlendMode: 'multiply' }} />
      <div className="pad" style={{ marginTop: 6 }}>
        <div className="ttl"><h1>{t(step === 'phone' ? bi('नमस्कार!', 'Welcome!') : bi('कोड टाका', 'Enter the code'))}</h1>
          <small>{t(step === 'phone' ? bi('तुमचा नोंदलेला मोबाईल नंबर टाका', 'Enter your registered mobile number') : bi(`+91 ${digits.slice(0, 5)} ${digits.slice(5)} वर 6 अंकी कोड पाठवला`, `We sent a 6-digit code to +91 ${digits.slice(0, 5)} ${digits.slice(5)}`))}</small></div>
      </div>

      {step === 'phone' ? (
        <div className="pad" style={{ marginTop: 18 }}>
          <label className="row" style={{ gap: 10, height: 60, borderRadius: 20, border: '2px solid var(--color-sage)', padding: '0 16px', background: '#fff' }}>
            <Phone size={20} style={{ color: 'var(--color-green-text)' }} />
            <b style={{ fontSize: 18 }}>+91</b>
            <input inputMode="numeric" autoComplete="tel-national" maxLength={11} value={digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits}
              onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void send()}
              aria-label={t(bi('मोबाईल नंबर', 'Mobile number'))} placeholder="98765 43210"
              style={{ flex: 1, border: 0, outline: 'none', fontSize: 20, fontWeight: 700, letterSpacing: '.02em', background: 'transparent', minWidth: 0 }} />
          </label>
          <Button full className="mt12" disabled={digits.length !== 10 || busy} onClick={() => void send()}>
            {busy ? t(bi('पाठवत आहे…', 'Sending…')) : t(bi('कोड पाठवा', 'Send code'))}<ArrowRight size={20} />
          </Button>
          <div className="mut s12 center mt12">{t(bi('खाते तुमची S4S टीम उघडते. नंबर बदलला असेल तर तुमच्या FE ला सांगा.', 'Your S4S team opens your account. If your number changed, tell your FE.'))}</div>
        </div>
      ) : (
        <div className="pad" style={{ marginTop: 18 }}>
          <div className="row" style={{ gap: 8, justifyContent: 'space-between' }} role="group" aria-label="OTP">
            {code.map((c, i) => (
              <input key={i} ref={(el) => { boxes.current[i] = el }} value={c} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={i === 0 ? 6 : 1}
                onChange={(e) => setDigit(i, e.target.value)} onKeyDown={(e) => { if (e.key === 'Backspace' && !c && i > 0) boxes.current[i - 1]?.focus() }}
                aria-label={`${i + 1}`}
                style={{ width: '15%', height: 60, borderRadius: 16, border: `2px solid ${c ? 'var(--color-charcoal)' : 'var(--color-sage)'}`, textAlign: 'center', fontSize: 24, fontWeight: 700, outline: 'none' }} />
            ))}
          </div>
          <Button full className="mt12" disabled={code.some((c) => !c) || busy} onClick={() => void verify()}><ShieldCheck size={20} />{busy ? t(bi('तपासत आहे…', 'Checking…')) : t(bi('पुढे', 'Continue'))}</Button>
          <div className="row between mt12">
            <button type="button" className="link-btn" onClick={() => { setStep('phone'); setCode(['', '', '', '', '', '']); setError(null) }}><ChevronLeft size={16} />{t(bi('नंबर बदला', 'Change number'))}</button>
            <button type="button" className="link-btn" disabled={resendIn > 0} style={resendIn > 0 ? { color: 'var(--color-grey)' } : undefined} onClick={() => void send()}>
              {resendIn > 0 ? t(bi(`पुन्हा पाठवा · ${resendIn}s`, `Resend · ${resendIn}s`)) : t(bi('पुन्हा पाठवा', 'Resend'))}
            </button>
          </div>
        </div>
      )}

      {error && <div className="pad mt12"><Note kind="warn">{error}</Note></div>}
      {usingMock && (
        <div className="pad mt16"><Note kind="rec">{step === 'phone' ? 'Demo: 98765 43210 (Rohini, live) · 98765 00002 (Kalpana, onboarding)' : `Demo code: ${devCode ?? '123456'}`}</Note></div>
      )}
    </main>
  )
}
