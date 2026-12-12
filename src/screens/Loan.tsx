import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Check, ChevronRight, CircleCheck, ClipboardCheck, Clock, Fan, Phone } from 'lucide-react'
import { Chip, Money, OwnershipDryer, Splash, Stones, TitleBand, bi, dayNum, monthLong, monthShort, shortDate, tel, useData, useMask, usePrefs, type Bi } from '@s4s/ui'
import { api, type EmiStatus } from '@/api'
import { HerDock } from '@/components/HerDock'
import { RATING } from './AuditReport'

const STATUS: Record<EmiStatus, Bi> = {
  on_track: bi('वेळेवर', 'On track'),
  due_soon: bi('लवकरच', 'Due soon'),
  overdue: bi('थकला', 'Overdue'),
}

/** माझा ड्रायर: how much of the dryer is hers, the next EMI, V4: My assets and Audits as two buttons, the PMFME subsidy stones. */
export function Loan() {
  const { t, lang } = usePrefs()
  const mask = useMask()
  const { data: loan } = useData(() => api.loan(), [])
  const { data: assets } = useData(() => api.assets(), [])
  const { data: audits } = useData(() => api.audits(), [])
  const [open, setOpen] = useState(0)
  const [history, setHistory] = useState(false)
  useEffect(() => { if (loan) setOpen(loan.subsidy.current) }, [loan])
  if (!loan) return <Splash />

  const pct = loan.emisTotal > 0 ? Math.round((loan.emisPaid / loan.emisTotal) * 100) : 0
  const lastLate = [...loan.history].reverse().find((h) => h.status === 'late')
  const st = loan.subsidy.stages[open]

  return (
    <main className="screen">
      <TitleBand title={bi('माझा ड्रायर', 'My dryer')} sub={bi('कर्ज व PMFME · मालकीकडे वाटचाल', 'Loan & PMFME · your path to owning it')}
        right={<a href={tel(loan.loanDeskPhone)} className="ib on-band" aria-label={t(bi('कर्ज डेस्कला फोन करा', 'Call the loan desk'))}><Phone size={20} /></a>} />

      <div className="pad" style={{ marginTop: 18 }}>
        <div className="tile row" style={{ gap: 12, padding: '14px 14px 22px' }}>
          <OwnershipDryer paid={loan.emisPaid} total={loan.emisTotal} />
          <div style={{ flex: 1 }}>
            <div className="num" style={{ fontSize: 54, fontWeight: 700, letterSpacing: '-.04em', lineHeight: 0.95 }}>{pct}<span style={{ fontSize: 26 }}>%</span></div>
            <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6, lineHeight: 1.3 }}>{t(bi('ड्रायर तुमचा झाला', 'of the dryer is yours'))}</div>
            <div style={{ fontSize: 12, fontWeight: 500, marginTop: 6, lineHeight: 1.45 }}>
              {t(bi('प्रत्येक हप्ता = एक हिरवा चौकोन', 'Each EMI = one green square'))}<br />
              {t(bi(`${loan.emisTotal} पैकी ${loan.emisPaid} हप्ते भरले`, `${loan.emisPaid} of ${loan.emisTotal} EMIs paid`))}
            </div>
          </div>
          <div className="strip" />
        </div>
      </div>

      <div className="pad" style={{ marginTop: 10 }}>
        <div className="card" style={{ padding: '11px 14px' }}>
          <div className="row" style={{ gap: 12 }}>
            <div style={{ width: 54, height: 54, borderRadius: 16, background: 'var(--color-charcoal)', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', lineHeight: 1.05, flex: 'none' }}>
              <b style={{ fontSize: 21 }}>{dayNum(loan.nextEmiDate)}</b><span style={{ fontSize: 11, fontWeight: 500 }}>{monthShort(loan.nextEmiDate, lang)}</span>
            </div>
            <div style={{ flex: 1 }}>
              <div className="lbl">{t(bi('पुढचा हप्ता · ऑटो-डेबिट', 'Next EMI · auto-debit'))}</div>
              <div style={{ fontSize: 23, fontWeight: 700, lineHeight: 1.25 }}><Money value={loan.emiAmount} /></div>
            </div>
            <Chip kind={loan.status === 'overdue' ? 'alert' : loan.status === 'due_soon' ? 'wait' : 'ok'}>{t(STATUS[loan.status])}</Chip>
          </div>
          <div className="row between" style={{ marginTop: 10, paddingTop: 10, borderTop: '1.5px solid var(--color-sage)', gap: 8 }}>
            <span className="s13 m">{t(bi('बाकी कर्ज', 'Outstanding'))} <b><Money value={loan.outstanding} /></b></span>
            <button type="button" className="pill-btn" style={{ height: 36 }} aria-expanded={history} onClick={() => setHistory(!history)}>
              <Clock size={16} />{t(history ? bi('लपवा', 'Hide') : bi('मागचे हप्ते', 'Past EMIs'))}
            </button>
          </div>
          {history && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 6, marginTop: 10 }}>
              {loan.history.map((h) => (
                <div key={h.month} title={shortDate(h.paidOn, lang)} style={{ height: 56, borderRadius: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, fontSize: 12, fontWeight: 700, background: h.status === 'late' ? '#fff' : 'var(--color-sage)', border: h.status === 'late' ? '1.5px solid var(--color-teal)' : '0', color: h.status === 'late' ? 'var(--color-charcoal)' : 'var(--color-green-text)' }}>
                  {h.status === 'late' ? <Clock size={15} style={{ color: 'var(--color-teal)' }} /> : <Check size={15} strokeWidth={2.6} />}
                  {monthShort(h.month, lang)}
                </div>
              ))}
              <div style={{ gridColumn: '1 / -1', fontSize: 12, fontWeight: 500, marginTop: 2 }}>
                {mask(t(lastLate
                  ? bi(`${monthLong(lastLate.month, 'mr')}चा हप्ता ${dayNum(lastLate.paidOn)} ${monthLong(lastLate.paidOn, 'mr')}ला भरला · ₹${lastLate.lateFee.toLocaleString('en-IN')} विलंब शुल्क`, `${monthLong(lastLate.month, 'en')} EMI paid on ${dayNum(lastLate.paidOn)} ${monthShort(lastLate.paidOn, 'en')} · ₹${lastLate.lateFee.toLocaleString('en-IN')} late fee`)
                  : bi('सर्व हप्ते वेळेवर भरले', 'All EMIs paid on time')))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 14 }}>
        <nav className="loan-links" aria-label={t(bi('मालमत्ता आणि तपासणी', 'Assets and audits'))}>
          <Link to="/loan/assets" className="ll-btn">
            <span className="ll-ic"><Fan size={20} /></span>
            <span className="grow"><b>{t(bi('माझी मालमत्ता', 'My assets'))}</b><small>{assets ? t(bi(`${assets.machines.length} मशीन · कोड`, `${assets.machines.length} machines · codes`)) : ' '}</small></span>
            <ChevronRight size={18} />
          </Link>
          <Link to="/loan/audits" className="ll-btn">
            <span className="ll-ic"><ClipboardCheck size={20} /></span>
            <span className="grow"><b>{t(bi('तपासणी', 'Audits'))}</b><small>{audits?.[0] ? `${monthShort(audits[0].month, lang)} · ${t(RATING[audits[0].overall].label)}` : t(bi('दर महिन्याला', 'Every month'))}</small></span>
            <ChevronRight size={18} />
          </Link>
        </nav>
      </div>

      <div className="pad" style={{ marginTop: 14 }}>
        <div className="row between"><b className="s16">{t(bi('PMFME अनुदान', 'PMFME subsidy'))}</b><span className="lbl"><Money value={loan.subsidy.amount} /> · {loan.subsidy.percent}%</span></div>
        <Stones labels={loan.subsidy.stages.map((s) => t(s.label))} current={loan.subsidy.current} open={open} onOpen={setOpen} />
        <div className="note ok" style={{ marginTop: 10 }} aria-live="polite">
          <CircleCheck size={18} />
          <span>{st ? mask(t(st.detail)) : ''}{st?.date ? ` · ${shortDate(st.date, lang)}` : ''}</span>
        </div>
      </div>
      <HerDock />
    </main>
  )
}
