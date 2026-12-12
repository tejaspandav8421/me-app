import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ChevronRight, TriangleAlert } from 'lucide-react'
import { BackButton, Button, CheckTile, DetailsBox, FooterBar, SelectedChips, TitleBand, bi, usePrefs } from '@s4s/ui'
import type { MachineType, MaintenanceIssue } from '@/api'
import { ISSUES, ISSUE_NAME, MACHINES, issuesLabel, machineOf } from '@/lib/crops'
import { ISSUE_ICON, MACHINE_ICON } from '@/components/MachineIcons'

const ORDER: MachineType[] = ['cutter', 'fbd', 'scd']
const ALL = Object.keys(ISSUE_NAME) as MaintenanceIssue[]

/**
 * देखभाल समस्या · Maintenance issue (V3, HP-1 + section 8; was "Raise a complaint / What's broken").
 * Pick a machine (Cutter · FBD · SCD), tick one or more issues (they stay ticked when you switch machine),
 * add details if you like, then Next → Show and tell. The selection lives in ?issues=&details= so Back keeps it.
 */
export function Maintenance() {
  const { t, lang } = usePrefs()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [issues, setIssues] = useState<MaintenanceIssue[]>(() => (params.get('issues') ?? '').split(',').filter((x): x is MaintenanceIssue => ALL.includes(x as MaintenanceIssue)))
  const [machine, setMachine] = useState<MachineType>(() => (params.get('machine') as MachineType) || (issues[0] ? machineOf(issues[0]) : 'cutter'))
  const [details, setDetails] = useState(params.get('details') ?? '')

  const toggle = (k: MaintenanceIssue) => setIssues((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]))
  const count = (m: MachineType) => issues.filter((k) => machineOf(k) === m).length
  const next = () => {
    const q = new URLSearchParams({ issues: issues.join(',') })
    if (details.trim()) q.set('details', details.trim())
    navigate(`/help/report?${q.toString()}`)
  }
  const nextLabel = !issues.length ? t(bi('आधी समस्या निवडा', 'Pick a problem first'))
    : issues.length === 1 ? `${t(bi('पुढे', 'Next'))} · ${t(ISSUE_NAME[issues[0]])}` : t(bi(`पुढे · ${issues.length} समस्या`, `Next · ${issues.length} problems`))

  return (
    <main className="screen no-dock" style={{ paddingBottom: 120 }}>
      <TitleBand title={bi('देखभाल समस्या', 'Maintenance issue')} sub={bi('मशीन निवडा, मग समस्या · एकापेक्षा जास्त चालतील', 'Pick the machine, then the problem · more than one is fine')} left={<BackButton to="/help" />} />

      <div className="pad" style={{ marginTop: 16 }}>
        <b className="s14">{t(bi('1. कोणते मशीन?', '1. Which machine?'))}</b>
        <div className="machine-tabs" role="tablist" aria-label={t(bi('मशीन', 'Machine'))}>
          {ORDER.map((m) => {
            const Icon = MACHINE_ICON[m]
            const n = count(m)
            return (
              <button key={m} type="button" role="tab" aria-selected={machine === m} className="machine-tab" onClick={() => setMachine(m)}>
                {n > 0 && <span className="count">{n}</span>}
                <span className="mi"><Icon size={26} /></span>
                <b>{t(MACHINES[m].name)}</b>
                <small>{t(bi(`${ISSUES[m].length} समस्या`, `${ISSUES[m].length} problems`))}</small>
              </button>
            )
          })}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 16 }}>
        <b className="s14">{t(bi(`2. ${MACHINES[machine].long.mr} मध्ये काय बिघडले?`, `2. What is wrong with the ${MACHINES[machine].long.en}?`))}</b>
        <div className="opt-grid" role="group" aria-label={t(MACHINES[machine].long)}>
          {ISSUES[machine].map((x) => {
            const Icon = ISSUE_ICON[x.key]
            return <CheckTile key={x.key} icon={<Icon size={20} />} label={t(x.name)} checked={issues.includes(x.key)} onToggle={() => toggle(x.key)} />
          })}
        </div>
      </div>

      {issues.length > 0 && (
        <div className="pad" style={{ marginTop: 16 }}>
          <div className="row between"><b className="s14">{t(bi(`निवडलेल्या समस्या (${issues.length})`, `Selected (${issues.length})`))}</b>
            <button type="button" className="link-btn s12" onClick={() => setIssues([])}>{t(bi('सर्व काढा', 'Clear all'))}</button></div>
          <div className="mt8">
            <SelectedChips items={issues.map((k) => ({ key: k, label: `${t(MACHINES[machineOf(k)].name)} · ${t(ISSUE_NAME[k])}` }))} onRemove={(k) => toggle(k as MaintenanceIssue)}
              removeLabel={(l) => t(bi(`${l} काढा`, `Remove ${l}`))} />
          </div>
        </div>
      )}

      <div className="pad" style={{ marginTop: 4 }}>
        <DetailsBox label={t(bi('3. आणखी तपशील', '3. More details'))} hint={t(bi('ऐच्छिक', 'Optional'))} value={details} onChange={setDetails}
          placeholder={t(bi('उदा. मोटर चालू होते पण पाते फिरत नाही', 'e.g. the motor runs but the blade does not turn'))} />
        <div className="lbl" style={{ marginTop: 6 }}>{t(bi('लिहायचे नसेल तर पुढच्या पानावर बोलून सांगा.', "Don't want to type? Say it on the next screen."))}</div>
      </div>

      <div className="pad" style={{ marginTop: 14 }}>
        <div className="note alert" style={{ fontSize: 12 }} role="note"><TriangleAlert size={16} /><span>{t(bi('धूर, आग किंवा विजेचा धक्का? मुख्य स्विच बंद करा, 112 ला फोन करा.', 'Smoke, fire or electric shock? Switch off the main switch and call 112.'))}</span></div>
      </div>

      <FooterBar>
        <Button full style={{ height: 54, fontSize: 16 }} disabled={!issues.length} onClick={next}>{nextLabel}{issues.length > 0 && <ChevronRight size={20} />}</Button>
        {issues.length > 1 && <div className="lbl center" style={{ marginTop: 6 }}>{issuesLabel(issues, lang)}</div>}
      </FooterBar>
    </main>
  )
}
