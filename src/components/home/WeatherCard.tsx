import { useState } from 'react'
import { Cloud, CloudLightning, CloudRain, CloudSun, Droplet, Sun, TriangleAlert, type LucideIcon } from 'lucide-react'
import { ListenButton, bi, shortDate, usePrefs, weekday, weekdayShort } from '@s4s/ui'
import type { Weather, WeatherIcon } from '@/api'
import { CardHead } from './CardHead'

const ICON: Record<WeatherIcon, { I: LucideIcon; c: string }> = {
  sun: { I: Sun, c: '#E0A21B' }, partly: { I: CloudSun, c: '#C9951E' }, cloud: { I: Cloud, c: '#7C8A96' },
  rain: { I: CloudRain, c: '#2F6E9E' }, storm: { I: CloudLightning, c: '#2F6E9E' },
}

/** H-1: 7-day forecast. Three days show at a time; the strip scrolls for the rest. Tap a day to see it on top. */
export function WeatherCard({ w }: { w: Weather }) {
  const { t, lang } = usePrefs()
  const [sel, setSel] = useState(0)
  if (!w.days?.length) return null
  const d = w.days[sel] || w.days[0]
  const alertDay = w.days.find((x) => x.rainPct >= w.alertAtPct)
  const label = (i: number) => (i === 0 ? t(bi('आज', 'Today')) : i === 1 ? t(bi('उद्या', 'Tomorrow')) : weekdayShort(w.days[i].date, lang))
  const { I, c } = ICON[d.icon]
  const say = bi(
    `${w.place.mr}: आज ${w.days[0].maxC} अंश, पाऊस ${w.days[0].rainPct} टक्के.${alertDay ? ` ${weekday(alertDay.date, 'mr')} पावसाची शक्यता ${alertDay.rainPct} टक्के, ड्रायर झाका.` : ''}`,
    `${w.place.en}: today ${w.days[0].maxC} degrees, ${w.days[0].rainPct} percent rain.${alertDay ? ` ${weekday(alertDay.date, 'en')} has a ${alertDay.rainPct} percent chance of rain, cover the dryers.` : ''}`,
  )
  return (
    <section className="home-card weather" aria-label={t(bi('हवामान', 'Weather'))}>
      <CardHead icon={<Sun size={18} />} title={t(bi('ऊन आणि पाऊस · 7 दिवस', 'Sun & rain · 7 days'))} right={<ListenButton compact text={say} />} />
      <div className="wx-now">
        <div className="grow">
          <span className="wx-place">{label(sel)} · {t(w.place)}</span>
          <div className="row gap8" style={{ alignItems: 'center', marginTop: 2 }}>
            <b className="wx-temp num">{d.maxC}°C</b>
            <span className={`wx-rain ${d.rainPct >= w.alertAtPct ? 'hi' : ''}`}><Droplet size={14} />{t(bi(`${d.rainPct}% पाऊस`, `${d.rainPct}% rain`))}</span>
          </div>
          <span className="mut s12">{t(bi(`किमान ${d.minC}°C`, `Low ${d.minC}°C`))} · {shortDate(d.date, lang)}</span>
        </div>
        <I size={58} color={c} strokeWidth={1.8} aria-hidden="true" />
      </div>
      {alertDay && (
        <button type="button" className="wx-alert" onClick={() => setSel(w.days.indexOf(alertDay))}>
          <TriangleAlert size={18} />
          <span>{t(bi(`पावसाचा इशारा: ${weekday(alertDay.date, 'mr')} (${alertDay.rainPct}%) · ड्रायर झाका / FBD वापरा`, `Rain alert: ${weekday(alertDay.date, 'en')} (${alertDay.rainPct}%) · cover dryers / use FBD`))}</span>
        </button>
      )}
      <div className="wx-strip-wrap">
        <div className="wx-strip" role="radiogroup" aria-label={t(bi('7 दिवसांचा अंदाज', '7-day forecast'))}>
          {w.days.map((x, i) => {
            const D = ICON[x.icon]
            return (
              <button key={x.date} type="button" role="radio" aria-checked={sel === i} className={`wx-day ${sel === i ? 'sel' : ''}`} onClick={() => setSel(i)}>
                <span className="s13 b">{label(i)}</span>
                <D.I size={26} color={D.c} aria-hidden="true" />
                <b className="num">{x.maxC}°C</b>
                <span className={`wx-rain sm ${x.rainPct >= w.alertAtPct ? 'hi' : ''}`}><Droplet size={11} />{x.rainPct}%</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="lbl center" style={{ marginTop: 4 }}>{t(bi('पुढचे दिवस पाहण्यासाठी सरकवा →', 'Swipe for the next days →'))}</div>
    </section>
  )
}
