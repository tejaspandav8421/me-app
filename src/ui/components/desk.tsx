import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { NavLink, Link } from 'react-router'
import { Search, X } from 'lucide-react'
import { usePrefs, bi, type Bi } from '../lib/i18n'
import { BellButton, BrandIcon, Chip, LangSwitch, Logo, womanIcon, type BrandIconName, type ChipKind } from './core'

export type DeskNavItem = { to: string; label: Bi; Icon: ComponentType<{ size?: number }>; count?: number; attention?: boolean }
export type SearchHit = { to: string; title: string; sub: string }

/** Desk portal frame: sidebar, sage band with title, search, language, bell. */
export function DeskShell({ nav, user, title, sub, actions, children, onSearch, onUserClick }: {
  nav: DeskNavItem[]; user: { initials: string; name: string; role: string }; title: Bi; sub: Bi | string; actions?: ReactNode; children: ReactNode
  onSearch?: (q: string) => Promise<SearchHit[]>; onUserClick?: () => void
}) {
  const { t } = usePrefs()
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  useEffect(() => {
    if (q.trim().length < 2 || !onSearch) { setHits([]); return }
    let live = true
    const id = setTimeout(() => { void onSearch(q.trim()).then((h) => { if (live) setHits(h.slice(0, 8)) }) }, 180)
    return () => { live = false; clearTimeout(id) }
  }, [q, onSearch])
  useEffect(() => { document.title = `${t(title)} · Surya Path Team` }, [t, title])
  return (
    <div className="desk">
      <aside className="desk-side">
        <Logo />
        <div className="mut s12" style={{ padding: '6px 10px 0' }}>{t(bi('सूर्य पथ · टीम पोर्टल', 'Surya Path · Team portal'))}</div>
        <nav className="desk-nav" aria-label="Desk">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <n.Icon size={19} /><span>{t(n.label)}</span>
              {!!n.count && <em className={n.attention ? 'att' : ''}>{n.count}</em>}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="desk-me" onClick={onUserClick} title="Switch role">
          <span className="desk-avatar">{user.initials}</span>
          <div><b>{user.name}</b><span>{user.role}</span></div>
        </button>
      </aside>
      <main className="desk-main">
        <div className="desk-band" />
        <div className="desk-top">
          <div className="ttl"><h1>{t(title)}</h1><small>{typeof sub === 'string' ? sub : t(sub)}</small></div>
          <div className="row gap8">
            <label className="desk-search">
              <Search size={18} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(bi('गट कोड, गाव, उमेदवार किंवा मोबाईल शोधा', 'Search group code, village, candidate or mobile'))} />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Clear"><X size={16} /></button>}
              {hits.length > 0 && (
                <div className="desk-search-results">
                  {hits.map((h) => <Link key={h.to + h.title} to={h.to} onClick={() => setQ('')}><b className="s13">{h.title}</b><span className="code">{h.sub}</span></Link>)}
                </div>
              )}
            </label>
            <span style={{ height: 40, display: 'flex' }}><LangSwitch /></span>
            <BellButton small unread />
            {actions}
          </div>
        </div>
        {children}
      </main>
    </div>
  )
}

export function Kpi({ label, value, note, attention }: { label: string; value: ReactNode; note: string; attention?: boolean }) {
  return <div className={`kpi ${attention ? 'att' : ''}`}><span>{label}</span><b className="num">{value}</b><em>{note}</em></div>
}
export function KpiRow({ children, cols = 4 }: { children: ReactNode; cols?: number }) {
  return <div className="kpis" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>{children}</div>
}

/** Card on the pipeline board. */
export function GroupCard({ code, village, people, age, chip, warn, onClick }: { code: string; village: string; people: number; age: string; chip?: { kind: ChipKind; label: string }; warn?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`group-card ${warn ? 'warn' : ''}`} onClick={onClick}>
      <span className="code">{code}</span><b>{village}</b>
      <div className="row between" style={{ marginTop: 6 }}>
        <span className="avs">{Array.from({ length: people }, (_, k) => <BrandIcon key={k} name={womanIcon(k + 1)} size={18} />)}</span>
        <span className={`age ${warn ? 'w' : ''}`}>{age}</span>
      </div>
      {chip && <Chip kind={chip.kind} mini icon={false}>{chip.label}</Chip>}
    </button>
  )
}
export function BoardColumn({ icon, title, owner, count, children, more }: { icon: BrandIconName; title: string; owner: string; count: number; children: ReactNode; more?: ReactNode }) {
  return (
    <section className="board-col" aria-label={title}>
      <div className="board-head">
        <span className="pipe-icon sm"><BrandIcon name={icon} size={24} /></span>
        <div><b>{title}</b><span>{owner}</span></div>
        <b className="board-count num">{count}</b>
      </div>
      {children}
      {more}
    </section>
  )
}

export function Drawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="ib sm" style={{ position: 'absolute', right: 18, top: 18 }} onClick={onClose} aria-label="Close"><X size={18} /></button>
        {children}
      </aside>
    </>
  )
}
