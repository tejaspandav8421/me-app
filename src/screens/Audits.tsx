import { Link } from 'react-router'
import { CalendarDays, ChevronRight, ClipboardCheck, Lightbulb, UserRound } from 'lucide-react'
import { BackButton, Splash, TitleBand, bi, monthLong, monthShort, shortDate, useData, usePrefs, yearNum } from '@s4s/ui'
import { api, type AuditRating } from '@/api'
import { HerDock } from '@/components/HerDock'
import { RATING } from './AuditReport'

/**
 * तपासणी · Audits (V4): the work place is audited every month, so the reports are listed month by month, newest first.
 * The strip on top shows the last months at a glance; each card opens that month's full report.
 */
export function Audits() {
  const { t, lang } = usePrefs()
  const { data } = useData(() => api.audits(), [])
  if (!data) return <Splash />
  const oldestFirst = [...data].reverse()

  return (
    <main className="screen">
      <TitleBand title={bi('तपासणी', 'Audits')} sub={bi('दर महिन्याचा जागा तपासणी अहवाल', 'Monthly work-place audit reports')} left={<BackButton to="/loan" />} />

      <div className="pad" style={{ marginTop: 16 }}>
        <section className="audit-trend" aria-label={t(bi('मागील तपासण्या', 'Recent audits'))}>
          <div className="row between"><b className="s15">{t(bi(`मागील ${data.length} महिने`, `Last ${data.length} months`))}</b>
            <span className="at-key">{(['good', 'fair', 'poor'] as AuditRating[]).map((r) => <span key={r}><i className={`r-${r}`} />{t(RATING[r].label)}</span>)}</span></div>
          <div className="at-row">
            {oldestFirst.map((a) => (
              <Link key={a.month} to={`/loan/audits/${a.month}`} className={`at-cell r-${a.overall}`} aria-label={`${monthLong(a.month, lang)} · ${t(RATING[a.overall].label)}`}>
                <i /><b>{monthShort(a.month, lang)}</b>
              </Link>
            ))}
          </div>
        </section>

        <div className="col gap8" style={{ marginTop: 14, marginBottom: 16 }}>
          {data.map((a, i) => {
            const total = a.counts.good + a.counts.fair + a.counts.poor
            return (
              <Link key={a.month} to={`/loan/audits/${a.month}`} className={`audit-card ${i === 0 ? 'latest' : ''}`}>
                <div className="row between gap8">
                  <span className="row gap8"><ClipboardCheck size={18} /><b className="s16">{monthLong(a.month, lang)} {yearNum(a.month)}</b>{i === 0 && <span className="chip chip-plain mini">{t(bi('नवीन', 'Latest'))}</span>}</span>
                  <span className={`rating-chip r-${a.overall}`}>{t(RATING[a.overall].label)}</span>
                </div>
                <div className="ac-meta">
                  <span><CalendarDays size={14} />{shortDate(a.inspectedOn, lang)}</span>
                  <span><UserRound size={14} />{t(a.auditor)}</span>
                </div>
                <div className="ac-bar" aria-hidden="true">
                  {(['good', 'fair', 'poor'] as AuditRating[]).map((r) => a.counts[r] > 0 && <i key={r} className={`r-${r}`} style={{ flex: a.counts[r] }} />)}
                </div>
                <div className="row between" style={{ marginTop: 6 }}>
                  <span className="mut s12">{t(bi(`${total} भाग · ${a.counts.good} चांगले · ${a.counts.fair} ठीक · ${a.counts.poor} कमकुवत`, `${total} parts · ${a.counts.good} good · ${a.counts.fair} fair · ${a.counts.poor} poor`))}</span>
                  <span className="row gap4 s12 b" style={{ color: 'var(--color-green-text)' }}><Lightbulb size={14} />{a.suggestions}<ChevronRight size={16} /></span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
      <HerDock />
    </main>
  )
}
