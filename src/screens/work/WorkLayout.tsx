import { createContext, useContext, useEffect, useState } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router'
import { ListenButton, MonthStrip, Segmented, TitleBand, bi, useData, usePrefs, type Bi, type Period } from '@s4s/ui'
import { api } from '@/api'
import { HerDock } from '@/components/HerDock'

type WorkCtx = { month: string; setSpeech: (b: Bi) => void; period: Period; setPeriod: (p: Period) => void }
const Ctx = createContext<WorkCtx>({ month: '', setSpeech: () => {}, period: 'day', setPeriod: () => {} })
export const useWork = () => useContext(Ctx)

const TABS = [
  { key: 'processing', label: bi('माझी प्रक्रिया', 'My processing') },
  { key: 'quality', label: bi('माझी गुणवत्ता', 'My quality') },
  { key: 'earnings', label: bi('माझी कमाई', 'My earnings') },
] as const

/**
 * माझे काम · My work: title band, three tabs on the band edge, and one month control shared by all tabs.
 * V4: the month switcher is a strip of months (year marked where it changes); one tap picks a month, nothing opens.
 * The month lives in ?month= so it survives tab changes; Daily / MTD / YTD lives in ?view=.
 */
export function WorkLayout() {
  const { t, lang } = usePrefs()
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const { data: range } = useData(() => api.work.range(), [])
  const [speech, setSpeech] = useState<Bi>(bi('माझे काम', 'My work'))
  const month = params.get('month') ?? range?.last ?? ''
  const period = (params.get('view') as Period | null) ?? 'day'
  const tab = (TABS.find((x) => pathname.endsWith(x.key)) ?? TABS[0]).key

  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  const setQuery = (m: string, p: Period) => setParams(p === 'day' ? { month: m } : { month: m, view: p }, { replace: true })
  const q = month ? `?month=${month}${period !== 'day' ? `&view=${period}` : ''}` : ''

  return (
    <main className="screen">
      <TitleBand title={bi('माझे काम', 'My work')} withSwitch right={<ListenButton compact onBand text={speech} />} />
      <Segmented label={t(bi('माझे काम', 'My work'))} value={tab} compact={lang === 'en'}
        items={TABS.map((x) => ({ key: x.key, label: t(x.label), to: `/work/${x.key}${q}` }))} />
      {range && month && (
        <>
          <MonthStrip value={month} min={range.first} max={range.last} current={range.current} onPick={(m) => setQuery(m, period)} />
          <Ctx.Provider value={{ month, setSpeech, period, setPeriod: (p) => setQuery(month, p) }}><Outlet /></Ctx.Provider>
        </>
      )}
      <HerDock />
    </main>
  )
}
