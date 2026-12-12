import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react'
import { Bell, Check, CircleCheck, Eye, EyeOff, Volume2, VolumeX } from 'lucide-react'
import { usePrefs, bi, type Bi } from '../lib/i18n'
import { rupees } from '../lib/format'
import { speak, stopSpeaking } from '../lib/speech'
import monogramUrl from '../assets/brand/monogram.png'
import logoUrl from '../assets/brand/logo-color.png'
import logoWhiteUrl from '../assets/brand/logo-white.png'

/* ------------------------------------------------------------------ S4S icon set */
const files = import.meta.glob('../assets/icons/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const ICONS: Record<string, string> = Object.fromEntries(Object.entries(files).map(([p, s]) => [p.split('/').pop()!.replace('.svg', ''), s]))

/**
 * Two-tone S4S icon (from the brand guidebook icon sheet). Name is row/column on the sheet, e.g. "r3c8" = sun.
 * Colours come from CSS: --icon-stroke and --icon-fill, so a parent can recolour it.
 */
export function BrandIcon({ name, size = 28, className = '', style, title }: { name: BrandIconName; size?: number; className?: string; style?: CSSProperties; title?: string }) {
  return (
    <span className={`brand-icon ${className}`} style={{ width: size, height: size, ...style }}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}
      dangerouslySetInnerHTML={{ __html: ICONS[name] ?? '' }} />
  )
}
export type BrandIconName = `r${1 | 2 | 3 | 4 | 5}c${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`

/** Friendly names for the icons the apps use (see docs/COMPONENTS.md for the full sheet). */
export const ICON = {
  woman1: 'r1c1', woman2: 'r1c2', woman3: 'r1c3', woman4: 'r1c4', woman5: 'r1c5',
  ginger: 'r1c6', onion: 'r1c7', garlic: 'r1c10', handSprout: 'r2c1', fieldsSun: 'r2c3', farmhouse: 'r2c5',
  sack: 'r2c6', packet: 'r2c7', crate: 'r2c9', leafLens: 'r3c3', handsPlant: 'r3c7', sun: 'r3c8', seal: 'r3c10',
  thermometer: 'r4c4', book: 'r4c5', truck: 'r4c8', fieldRows: 'r4c9', wastage: 'r5c1', bottle: 'r5c3',
  wateringCan: 'r5c4', tractor: 'r5c5', tree: 'r5c8',
} as const satisfies Record<string, BrandIconName>

/** One of the five women from the icon set, chosen by a 1–5 index (used as avatars). */
export const womanIcon = (i: number): BrandIconName => `r1c${(((i - 1) % 5) + 5) % 5 + 1}` as BrandIconName

export function Avatar({ i, size = 36, iconSize, className = '', children }: { i: number; size?: number; iconSize?: number; className?: string; children?: ReactNode }) {
  return (
    <span className={`avatar ${className}`} style={{ width: size, height: size, borderRadius: size / 2 }}>
      <BrandIcon name={womanIcon(i)} size={iconSize ?? Math.round(size * 0.78)} />
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ brand marks */
export function Monogram({ height = 24 }: { height?: number }) {
  return <img src={monogramUrl} alt="S4S Technologies" style={{ height, width: 'auto' }} />
}
export function Logo({ height = 34, white = false, className = 'logo' }: { height?: number; white?: boolean; className?: string }) {
  return <img className={className} src={white ? logoWhiteUrl : logoUrl} alt="S4S Technologies" style={{ height, width: 'auto' }} />
}
export function TeamTag({ children = 'Team' }: { children?: ReactNode }) {
  return <span className="team-tag">{children}</span>
}

/* ------------------------------------------------------------------ title band */
/** Guidebook page device: sage band, charcoal bar, bold title, subtitle in the other language. */
export function TitleBand({ title, sub, left, right, withSwitch = false, children }: { title: Bi; sub?: Bi | string; left?: ReactNode; right?: ReactNode; withSwitch?: boolean; children?: ReactNode }) {
  const { t, other } = usePrefs()
  return (
    <header className={`title-band ${withSwitch ? 'with-switch' : ''}`}>
      <div className="row" style={{ gap: 10, alignItems: 'flex-start', minWidth: 0 }}>
        {left}
        <div className="ttl">
          <h1>{t(title)}</h1>
          <small>{sub == null ? other(title) : typeof sub === 'string' ? sub : t(sub)}</small>
        </div>
      </div>
      {right}
      {children}
    </header>
  )
}

/* ------------------------------------------------------------------ buttons */
type BtnKind = 'pri' | 'ok' | 'sec' | 'att' | 'light'
type BtnSize = 'lg' | 'md' | 'sm' | 'xs'
export function Button({ kind = 'pri', size = 'lg', full, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; size?: BtnSize; full?: boolean }) {
  return <button type="button" className={`btn btn-${kind} ${size === 'lg' ? '' : size} ${full ? 'full' : ''} ${className}`} {...rest}>{children}</button>
}
export function IconButton({ label, small, onBand, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; small?: boolean; onBand?: boolean }) {
  return <button type="button" className={`ib ${small ? 'sm' : ''} ${onBand ? 'on-band' : ''} ${className}`} aria-label={label} title={label} {...rest}>{children}</button>
}

/** मरा | EN switch. */
export function LangSwitch() {
  const { lang, setLang, t } = usePrefs()
  return (
    <button type="button" className="ib lang-switch" onClick={() => setLang(lang === 'mr' ? 'en' : 'mr')} aria-label={t(bi('भाषा बदला', 'Change language'))}>
      <span className={lang === 'mr' ? 'on' : ''}>मरा</span><span className="sep">|</span><span className={lang === 'en' ? 'on' : ''}>EN</span>
    </button>
  )
}

export function BellButton({ unread, onClick, small }: { unread?: boolean; onClick?: () => void; small?: boolean }) {
  const { t } = usePrefs()
  return (
    <button type="button" className={`ib ${small ? 'sm' : ''}`} onClick={onClick} aria-label={t(bi('सूचना', 'Notifications'))} style={small ? { width: 40, height: 40 } : undefined}>
      <Bell size={small ? 18 : 20} />{unread && <span className="bell-dot" />}
    </button>
  )
}

/** Section heading with an icon tile, a title and a one-line explanation (Commodity-wise, Overall, My improvements). */
export function SectionHead({ icon, title, sub, right, id }: { icon: ReactNode; title: string; sub?: string; right?: ReactNode; id?: string }) {
  return (
    <div className="section-head" id={id}>
      <span className="section-icon">{icon}</span>
      <div className="grow"><b>{title}</b>{sub && <span>{sub}</span>}</div>
      {right}
    </div>
  )
}

/* ------------------------------------------------------------------ chips, pills, notes */
export type ChipKind = 'ok' | 'wait' | 'att' | 'alert' | 'rej' | 'plain'
export function Chip({ kind = 'ok', icon, mini, children, style, className = '' }: { kind?: ChipKind; icon?: ReactNode | false; mini?: boolean; children: ReactNode; style?: CSSProperties; className?: string }) {
  const def = kind === 'ok' ? <Check size={mini ? 13 : 15} strokeWidth={2.4} /> : null
  return <span className={`chip chip-${kind} ${mini ? 'mini' : ''} ${className}`} style={style}>{icon === false ? null : icon ?? def}{children}</span>
}
export function Pill({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <span className="pill" style={style}>{children}</span>
}
export function Note({ kind = 'rec', icon, children, style }: { kind?: 'warn' | 'rec' | 'ok' | 'alert'; icon?: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return <div className={`note ${kind}`} style={style} role={kind === 'alert' ? 'alert' : undefined}>{icon}<span>{children}</span></div>
}

/* ------------------------------------------------------------------ money */
/** Money always goes through here so "Hide ₹" masks every figure at once. */
export function Money({ value, className = '' }: { value: number; className?: string }) {
  const { hideMoney } = usePrefs()
  if (hideMoney) return <span className={`num ${className}`} aria-label="hidden amount" style={{ letterSpacing: '.08em' }}>₹ ••••</span>
  return <span className={`num ${className}`}>{rupees(value)}</span>
}
/** Masks ₹ amounts inside running text when "Hide ₹" is on. */
export function useMask() {
  const { hideMoney } = usePrefs()
  return (s: string) => (hideMoney ? s.replace(/₹\s?[\d,]+/g, '₹ ••••') : s)
}
export function HideMoneyButton({ className = 'ib', size = 18, style }: { className?: string; size?: number; style?: CSSProperties }) {
  const { hideMoney, setHideMoney, t } = usePrefs()
  return (
    <button type="button" className={className} style={style} aria-pressed={hideMoney} onClick={() => setHideMoney(!hideMoney)}
      aria-label={t(hideMoney ? bi('रक्कम दाखवा', 'Show amounts') : bi('रक्कम लपवा', 'Hide amounts'))}>
      {hideMoney ? <Eye size={size} /> : <EyeOff size={size} />}
    </button>
  )
}

/* ------------------------------------------------------------------ listen (ऐका) */
export function ListenButton({ text, label, className = 'pill-btn', compact = false, onBand = false }: { text: Bi; label?: Bi; className?: string; compact?: boolean; onBand?: boolean }) {
  const { t, lang } = usePrefs()
  const [playing, setPlaying] = useState(false)
  useEffect(() => () => stopSpeaking(), [])
  const onClick = () => {
    if (playing) { stopSpeaking(); setPlaying(false); return }
    setPlaying(true)
    speak(t(text), lang, () => setPlaying(false))
  }
  const name = label ? t(label) : t(bi('ऐका', 'Listen'))
  return (
    <button type="button" className={compact ? `ib ${onBand ? 'on-band' : ''}` : className} onClick={onClick} aria-pressed={playing} aria-label={compact ? name : undefined}
      style={compact ? { color: 'var(--color-green-text)' } : onBand ? { borderColor: '#fff' } : undefined}>
      {playing ? <VolumeX size={compact ? 20 : 18} /> : <Volume2 size={compact ? 20 : 18} />}
      {!compact && name}
    </button>
  )
}

/* ------------------------------------------------------------------ overlays */
export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <div className="sheet-handle" />
        {children}
      </div>
    </>
  )
}

/** Place once per app. Call `toast('…')` from usePrefs() anywhere. */
export function Toast({ desk = false }: { desk?: boolean }) {
  const { toastMsg } = usePrefs()
  if (!toastMsg) return null
  return <div className={`toast ${desk ? 'desk' : ''}`} role="status"><CircleCheck size={20} />{toastMsg}</div>
}

/** Fixed bottom bar for the main action on focused task screens. */
export function FooterBar({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="footer-bar">
      {hint && <div className="mut s12 row gap6" style={{ justifyContent: 'center', marginBottom: 8 }}>{hint}</div>}
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ progress */
export function ProgressBar({ value, max = 100, height = 8, label }: { value: number; max?: number; height?: number; label?: string }) {
  const p = Math.max(0, Math.min(100, (value / max) * 100))
  return <div className="pbar" style={{ height, borderRadius: height / 2 }} role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-label={label}><i style={{ width: `${p}%` }} /></div>
}
/** Segmented bar: one piece per item (documents, candidates verified …). */
export function SegBar({ total, done, attention = 0 }: { total: number; done: number; attention?: number }) {
  return (
    <div className="bar-seg" role="progressbar" aria-valuenow={done} aria-valuemax={total}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'on' : i < done + attention ? 'att' : ''} />)}
    </div>
  )
}
export function Steps12({ done, total = 12 }: { done: number; total?: number }) {
  return <div className="steps12" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }} aria-label={`${done} / ${total}`}>{Array.from({ length: total }, (_, k) => <i key={k} className={k < done ? 'd' : k === done ? 'c' : ''} />)}</div>
}

export function Splash() {
  return <div className="splash"><Monogram height={40} /></div>
}
