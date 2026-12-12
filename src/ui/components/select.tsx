import type { ReactNode } from 'react'
import { Check, ChevronRight, Plus, X } from 'lucide-react'

/**
 * Multi-select building blocks (V2 "What's broken?"):
 * CheckTile — a card with an icon, a label and a checkbox; tap to select / deselect.
 * SelectedChips — what is picked so far, each with × to remove.
 * OtherCard — the clear "Other" entry that opens the list of extra options.
 * DetailsBox — a short free-text field for extra details.
 */
export function CheckTile({ icon, label, checked, onToggle }: { icon: ReactNode; label: string; checked: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className="opt-tile" onClick={onToggle}>
      <span className="ic">{icon}</span>
      <b>{label}</b>
      <span className="box" aria-hidden="true">{checked && <Check size={15} strokeWidth={3.4} />}</span>
    </button>
  )
}

export function SelectedChips({ items, onRemove, removeLabel }: { items: { key: string; label: string }[]; onRemove: (key: string) => void; removeLabel: (label: string) => string }) {
  return (
    <div className="sel-chips">
      {items.map((x) => (
        <span key={x.key} className="sel-chip">{x.label}<button type="button" aria-label={removeLabel(x.label)} onClick={() => onRemove(x.key)}><X size={14} strokeWidth={3} /></button></span>
      ))}
    </div>
  )
}

export function OtherCard({ title, sub, count, onOpen }: { title: string; sub: string; count: number; onOpen: () => void }) {
  return (
    <button type="button" className={`other-card ${count ? 'has' : ''}`} onClick={onOpen} aria-haspopup="dialog">
      <span className="plus"><Plus size={22} strokeWidth={2.6} /></span>
      <span className="grow"><b className="s15" style={{ display: 'block' }}>{title}</b><span className="mut s12">{sub}</span></span>
      {count > 0 ? <span className="count">{count}</span> : <ChevronRight size={20} />}
    </button>
  )
}

export function DetailsBox({ label, hint, value, onChange, placeholder, required }: { label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder: string; required?: boolean }) {
  return (
    <label className="details-box" style={{ display: 'block' }}>
      <span className="row between"><b className="s14">{label}</b>{hint && <span className={`s12 ${required && !value.trim() ? '' : 'mut'}`} style={{ color: required && !value.trim() ? 'var(--color-warn)' : undefined, fontWeight: 700 }}>{hint}</span>}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={240} aria-required={required} />
    </label>
  )
}
