import { BackButton, Chip, Splash, TitleBand, bi, shortDate, useData, usePrefs } from '@s4s/ui'
import { api, type MachineType } from '@/api'
import { HerDock } from '@/components/HerDock'
import { MACHINE_ICON } from '@/components/MachineIcons'
import { MACHINES } from '@/lib/crops'

const ORDER: MachineType[] = ['fbd', 'scd', 'cutter']

/**
 * माझी मालमत्ता · My assets (V4: renamed from "My machines"; opened from the Loan tab's My assets button).
 * Machine counts by type (FBD, SCD, Cutter) and every machine's code, install date and status. The audits have their own page.
 */
export function Assets() {
  const { t } = usePrefs()
  const { data } = useData(() => api.assets(), [])
  if (!data) return <Splash />

  return (
    <main className="screen">
      <TitleBand title={bi('माझी मालमत्ता', 'My assets')} sub={bi('मशीन आणि त्यांचे कोड', 'Machines and their codes')} left={<BackButton to="/loan" />} />

      <div className="pad" style={{ marginTop: 16 }}>
        <div className="row between"><b className="s16">{t(bi('माझी मशीन', 'My machines'))}</b><span className="mut s12">{t(bi(`एकूण ${data.machines.length}`, `${data.machines.length} in all`))}</span></div>
        <div className="asset-counts">
          {ORDER.map((m) => {
            const Icon = MACHINE_ICON[m]
            const n = data.machines.filter((x) => x.type === m).length
            return <div key={m} className="asset-count"><span className="mi"><Icon size={22} /></span><b className="num">{n}</b><span>{t(MACHINES[m].name)}</span></div>
          })}
        </div>
        <div className="col gap8" style={{ marginTop: 10, marginBottom: 16 }}>
          {ORDER.map((m) => {
            const list = data.machines.filter((x) => x.type === m)
            if (!list.length) return null
            const Icon = MACHINE_ICON[m]
            return (
              <section key={m} className="asset-type">
                <div className="row gap10"><span className="mi sm"><Icon size={18} /></span><b className="grow s15">{t(MACHINES[m].long)}</b><span className="mut s12">{t(bi(`${list.length} मशीन`, `${list.length} machine${list.length > 1 ? 's' : ''}`))}</span></div>
                {list.map((x) => (
                  <div key={x.code} className="asset-row">
                    <span className="code num">{x.code}</span>
                    <span className="mut s12 grow">{t(bi(`बसवले ${shortDate(x.installedOn, 'mr')}`, `Installed ${shortDate(x.installedOn, 'en')}`))}</span>
                    {x.status === 'working' ? <Chip mini>{t(bi('चालू', 'Working'))}</Chip> : <Chip kind="att" mini>{t(bi('दुरुस्ती', 'In repair'))}</Chip>}
                  </div>
                ))}
              </section>
            )
          })}
        </div>
      </div>
      <HerDock />
    </main>
  )
}
