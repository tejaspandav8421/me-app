import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { GradeBadge, ListenButton, bi, usePrefs } from '@s4s/ui'
import type { BoardRow, TopThree } from '@/api'
import { CardHead } from './CardHead'

type Tab = 'score' | 'grade' | 'days'
/** V4: softer medal tones. */
const MEDAL = ['#CDAE55', '#A9B1B7', '#BF8C66']
const pct = (r: BoardRow) => Math.round((r.daysWorked / r.daysTotal) * 1000) / 10

/** H-3: her against the top 3 DCMs of the cluster on quality score, grade and days worked. */
export function TopThreeCard({ b }: { b: TopThree }) {
  const { t } = usePrefs()
  const [tab, setTab] = useState<Tab>('score')
  if (!b.top?.length) return null
  const third = b.top[b.top.length - 1]
  const value = (r: BoardRow) => (tab === 'score' ? Number(r.qualityScore ?? 0).toFixed(1) : tab === 'days' ? `${pct(r)}%` : null)
  const bar = (r: BoardRow) => (tab === 'score' ? Number(r.qualityScore ?? 0) : tab === 'days' ? pct(r) : Number(r.aBagsPct ?? 0))
  const me = b.me
  const gap = Math.max(0, Math.round((Number(third.qualityScore ?? 0) - Number(me.qualityScore ?? 0)) * 10) / 10)
  const daysNeeded = Math.max(0, Math.ceil((b.targetDaysPct / 100) * me.daysTotal) - me.daysWorked)
  const aNeeded = Math.max(0, b.gradeATargetPct - me.aBagsPct)
  const tip = tab === 'score' ? (gap > 0 ? bi(`टॉप 3 साठी आणखी ${gap} गुण`, `+${gap} points to reach the top 3`) : bi('तुम्ही टॉप 3 मध्ये आहात!', 'You are in the top 3!'))
    : tab === 'days' ? (daysNeeded > 0 ? bi(`${b.targetDaysPct}% लक्ष्यासाठी आणखी ${daysNeeded} दिवस काम`, `Just ${daysNeeded} more active days to hit the ${b.targetDaysPct}% target`) : bi('दिवसांचे लक्ष्य पूर्ण!', 'Days target reached!'))
      : (aNeeded > 0 ? bi(`A श्रेणीसाठी ${b.gradeATargetPct}% बॅग A हव्यात (तुमच्या ${me.aBagsPct}%)`, `${b.gradeATargetPct}% A bags give grade A (you: ${me.aBagsPct}%)`) : bi('A श्रेणी मिळाली!', 'Grade A reached!'))
  const say = bi(`तुम्ही ${me.rankOf} पैकी ${me.rank} व्या आहात. गुणवत्ता गुण ${me.qualityScore}. ${tip.mr}.`, `You are ${me.rank} of ${me.rankOf}. Quality score ${me.qualityScore}. ${tip.en}.`)

  return (
    <section className="home-card top3" aria-label={t(bi('टॉप 3 आणि मी', 'Top 3 vs me'))}>
      <CardHead icon={<Trophy size={18} />} title={t(bi('टॉप 3 आणि मी', 'Top 3 vs me'))} sub={t(b.cluster)} right={<ListenButton compact text={say} />} />
      <div className="t3-tabs" role="tablist">
        {([['score', bi('गुणवत्ता गुण', 'Quality score')], ['grade', bi('श्रेणी', 'Grade')], ['days', bi('कामाचे दिवस', 'Days worked')]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t(l)}</button>
        ))}
      </div>
      <div className="t3-list">
        {b.top.map((r, i) => (
          <div key={r.id} className="t3-row">
            <span className="medal" style={{ background: MEDAL[i] }}>{i + 1}</span>
            <span className="face" style={{ width: 34, height: 34, fontSize: 12, background: 'var(--color-grey)' }}>{r.initials || t(r.name).split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
            <b className="grow">{t(r.name)}</b>
            {tab === 'grade' ? <span className="row gap6"><span className="mut s12">A {r.aBagsPct}%</span><GradeBadge grade={r.grade} /></span> : <b className="num t3-val">{value(r)}</b>}
            <span className="t3-bar"><i style={{ width: `${bar(r)}%` }} /></span>
          </div>
        ))}
      </div>
      <div className="t3-me">
        <div className="row gap10">
          <span className="face" style={{ width: 38, height: 38, fontSize: 12, background: 'var(--color-green-text)' }}>{me.initials || t(me.name).split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
          <span className="grow"><b className="s14" style={{ display: 'block' }}>{t(bi('तुम्ही', 'You'))}: {t(me.name)}</b><span className="mut s12">#{me.rank} / {me.rankOf}{tab === 'days' ? ` · ${t(bi(`${me.daysTotal} पैकी ${me.daysWorked} दिवस`, `${me.daysWorked} of ${me.daysTotal} days`))}` : ''}</span></span>
          {tab === 'grade' ? <span className="row gap6"><span className="mut s12">A {me.aBagsPct}%</span><GradeBadge grade={me.grade} /></span> : <b className="num" style={{ fontSize: 26 }}>{value(me)}</b>}
        </div>
        <span className="t3-bar me"><i style={{ width: `${bar(me)}%` }} /><em style={{ left: `${tab === 'score' ? third.qualityScore : tab === 'days' ? b.targetDaysPct : b.gradeATargetPct}%` }} /></span>
        <span className="t3-tip">{t(tip)}</span>
      </div>
    </section>
  )
}
