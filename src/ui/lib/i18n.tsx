import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * Every piece of copy is a bilingual pair. Marathi is the default.
 * `t(pair)` gives the current language; `other(pair)` the small gloss under titles.
 */
export type Lang = 'mr' | 'en'
export type Bi = { mr: string; en: string }
export const bi = (mr: string, en: string): Bi => ({ mr, en })
export const pick = (pair: Bi, lang: Lang) => pair[lang]
export const otherLang = (lang: Lang): Lang => (lang === 'mr' ? 'en' : 'mr')

const MONTHS: Record<Lang, string[]> = {
  mr: ['जाने', 'फेब्रु', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}
const MONTHS_LONG: Record<Lang, string[]> = {
  mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}
const WEEKDAYS: Record<Lang, string[]> = {
  mr: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
}
const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  mr: ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
}

/** Dates travel as ISO strings (YYYY-MM-DD). Parsed in UTC so the day never shifts. */
const parse = (iso: string) => {
  if (!iso || typeof iso !== 'string') return new Date()
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
export const isoDay = (d: Date) => d.toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + n); return isoDay(d) }
export const monthShort = (iso: string, lang: Lang) => MONTHS[lang][parse(iso).getUTCMonth()]
export const monthLong = (iso: string, lang: Lang) => MONTHS_LONG[lang][parse(iso).getUTCMonth()]
export const weekday = (iso: string, lang: Lang) => WEEKDAYS[lang][parse(iso).getUTCDay()]
export const weekdayShort = (iso: string, lang: Lang) => WEEKDAYS_SHORT[lang][parse(iso).getUTCDay()]
export const dayNum = (iso: string) => parse(iso).getUTCDate()
export const yearNum = (iso: string) => parse(iso).getUTCFullYear()
/** "5 नोव्हें" / "5 Nov" */
export const shortDate = (iso: string, lang: Lang) => `${dayNum(iso)} ${monthShort(iso, lang)}`
/** "गुरु, 22 ऑक्टो" / "Thu, 22 Oct" */
export const dayLabel = (iso: string, lang: Lang) => `${weekdayShort(iso, lang)}, ${shortDate(iso, lang)}`
/** "ऑक्टोबर 2026" */
export const monthYear = (iso: string, lang: Lang) => `${monthLong(iso, lang)} ${yearNum(iso)}`
/** "06 Nov 2026" */
export const longDate = (iso: string, lang: Lang) => `${String(dayNum(iso)).padStart(2, '0')} ${monthShort(iso, lang)} ${yearNum(iso)}`
export const monthKey = (iso: string) => `${(iso || isoDay(new Date())).slice(0, 7)}-01`
export const addMonths = (key: string, n: number) => { const d = parse(key); d.setUTCMonth(d.getUTCMonth() + n, 1); return isoDay(d) }
export const daysInMonth = (key: string) => { const d = parse(key); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() }

/* ---------------------------------------------------------------- preferences + toast */

type Prefs = {
  lang: Lang
  setLang: (l: Lang) => void
  hideMoney: boolean
  setHideMoney: (v: boolean) => void
  t: (p: Bi) => string
  other: (p: Bi) => string
  toast: (msg: string) => void
  toastMsg: string | null
}
const Ctx = createContext<Prefs | null>(null)

const read = <T,>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(k); return v == null ? fallback : (JSON.parse(v) as T) } catch { return fallback }
}
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode: keep in memory */ } }

/**
 * Wrap each app once. Language and "Hide ₹" are per-phone conveniences kept in localStorage
 * (they also belong in the user's profile on the backend if you want them to follow her).
 */
export function PrefsProvider({ children, storageKey = 's4s', defaultLang = 'mr' }: { children: ReactNode; storageKey?: string; defaultLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => read(`${storageKey}.lang`, defaultLang))
  const [hideMoney, setHide] = useState<boolean>(() => read(`${storageKey}.hideMoney`, false))
  const [toastMsg, setToast] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { document.documentElement.lang = lang === 'mr' ? 'mr' : 'en' }, [lang])
  const setLang = useCallback((l: Lang) => { setLangState(l); write(`${storageKey}.lang`, l) }, [storageKey])
  const setHideMoney = useCallback((v: boolean) => { setHide(v); write(`${storageKey}.hideMoney`, v) }, [storageKey])
  const toast = useCallback((msg: string) => {
    setToast(msg)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo<Prefs>(() => ({
    lang, setLang, hideMoney, setHideMoney, toast, toastMsg,
    t: (p) => (p ? p[lang] ?? p.en ?? p.mr ?? '' : ''),
    other: (p) => (p ? p[otherLang(lang)] ?? p.en ?? p.mr ?? '' : ''),
  }), [lang, setLang, hideMoney, setHideMoney, toast, toastMsg])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePrefs must be used inside <PrefsProvider>')
  return v
}
