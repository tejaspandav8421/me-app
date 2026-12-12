import type { InputHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Camera, Check, CircleAlert, CircleCheck, Plus, X } from 'lucide-react'
import { Avatar, BrandIcon, Chip, type BrandIconName, type ChipKind } from './core'

/* ------------------------------------------------------------------ pipeline strip */
export type PipeStage = { icon: BrandIconName; label: string; count: number; mine?: boolean }
/** Six stages in a row with counts; the stages that are this person's move are tinted. */
export function PipelineStrip({ title, legend, stages }: { title: string; legend: string; stages: PipeStage[] }) {
  return (
    <div className="card pipe-strip">
      <div className="row between"><b className="s14">{title}</b><span className="mut s12"><i className="pipe-dot" />{legend}</span></div>
      <div className="pipe-row">
        {stages.map((s) => (
          <div key={s.label} className={`pipe-stage ${s.mine ? 'mine' : ''}`}>
            <span className="pipe-icon"><BrandIcon name={s.icon} size={28} /></span>
            <b className="num">{s.count}</b><em>{s.label}</em>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ task card */
export function TaskCard({ kind, chip, chipIcon, code, title, body, foot, action, to }: {
  kind: 'att' | 'ok' | 'plain'; chip: string; chipIcon: ReactNode; code: string; title: string; body: string; foot: string; action: string; to: string
}) {
  return (
    <Link to={to} className={`task ${kind === 'att' ? 'att' : ''}`}>
      <div className="row between"><Chip kind={kind} icon={chipIcon}>{chip}</Chip><span className="code">{code}</span></div>
      <b className="task-title">{title}</b>
      <p>{body}</p>
      <div className="row between" style={{ marginTop: 8 }}>
        <span className="mut s12">{foot}</span>
        <span className={`btn xs ${kind === 'att' ? 'btn-pri' : 'btn-sec'}`}>{action}<ArrowRight size={16} /></span>
      </div>
    </Link>
  )
}

/* ------------------------------------------------------------------ candidate picker */
export type CandidateDot = { id: string; name: string; avatar: number; status: 'done' | 'cur' | 'todo'; sub?: string }
export function CandidatePicker({ items, onPick, onAdd, addLabel }: { items: CandidateDot[]; onPick: (id: string) => void; onAdd?: () => void; addLabel?: string }) {
  return (
    <div className="row gap10 wrap" role="tablist">
      {items.map((c) => (
        <button key={c.id} type="button" role="tab" aria-selected={c.status === 'cur'} className={`cand ${c.status === 'cur' ? 'cur' : ''}`} onClick={() => onPick(c.id)}>
          <Avatar i={c.avatar} iconSize={28}>{c.status === 'done' && <em><Check size={10} strokeWidth={3} /></em>}</Avatar>
          <b>{c.name}</b>
          {c.sub && <span className="mut" style={{ fontSize: 11 }}>{c.sub}</span>}
        </button>
      ))}
      {onAdd && (
        <button type="button" className="cand add" onClick={onAdd}>
          <span className="avatar"><Plus size={18} /></span><b>{addLabel}</b>
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ yes / no rows */
export function YesNoRow<V extends string>({ icon, question, hint, value, options, onChange, todoLabel = '· answer' }: {
  icon: BrandIconName | ReactNode; question: string; hint: string; value: V | null; options: { value: V; label: string; negative?: boolean }[]; onChange: (v: V) => void; todoLabel?: string
}) {
  return (
    <div className={`yn ${value == null ? 'todo' : ''}`}>
      <span className="yn-icon">{typeof icon === 'string' ? <BrandIcon name={icon as BrandIconName} size={30} /> : icon}</span>
      <div className="yn-q"><b data-todo={todoLabel}>{question}</b><span>{hint}</span></div>
      <div className={`yn-switch ${options.length === 3 ? 'three' : ''}`} role="radiogroup" aria-label={question}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={o.negative ? 'no' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ measurement row (site audit) */
export function MeasureRow({ icon, label, children, status, statusLabel, stack, extra }: {
  icon: BrandIconName | ReactNode; label: string; children: ReactNode; status: 'ok' | 'att' | 'todo'; statusLabel: string; stack?: boolean; extra?: ReactNode
}) {
  const row = (
    <>
      <span className="yn-icon">{typeof icon === 'string' ? <BrandIcon name={icon as BrandIconName} size={30} /> : icon}</span>
      <div className="yn-q"><span>{label}</span>{children}</div>
      <Chip kind={status === 'todo' ? 'plain' : status} mini icon={status === 'ok' ? <Check size={13} /> : status === 'att' ? <CircleAlert size={13} /> : false}>{statusLabel}</Chip>
    </>
  )
  if (stack) return <div className={`measure stack ${status === 'att' ? 'bad' : ''}`}><div className="row gap10" style={{ width: '100%' }}>{row}</div>{extra}</div>
  return <div className={`measure ${status === 'att' ? 'bad' : ''}`}>{row}</div>
}

export function HoursPicker<V extends string>({ options, value, onChange, label }: { options: { value: V; label: string }[]; value: V | null; onChange: (v: V) => void; label: string }) {
  return (
    <div className="hours" role="radiogroup" aria-label={label}>
      {options.map((o) => <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  )
}

/* ------------------------------------------------------------------ document tile */
export type DocKind = 'photo' | 'id' | 'bill'
/** A document slot: dashed amber when required and missing, dashed grey when optional, white when captured. */
export function DocTile({ title, state, sub, kind, previewUrl, onFile, onRemove, accept = 'image/*' }: {
  title: string; state: 'ok' | 'req' | 'opt'; sub: string; kind: DocKind; previewUrl?: string; onFile?: (f: File) => void; onRemove?: () => void; accept?: string
}) {
  const input = onFile && <input type="file" accept={accept} capture="environment" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
  if (state === 'ok') {
    return (
      <div className="doc ok">
        {previewUrl ? <span className="doc-thumb" style={{ backgroundImage: `url(${previewUrl})` }} /> : <DocArt kind={kind} />}
        <div className="doc-text"><b>{title}</b><span className="g"><CircleCheck size={14} />{sub}</span></div>
        {onRemove && <button type="button" className="doc-remove" onClick={onRemove} aria-label={`Remove ${title}`}><X size={14} /></button>}
      </div>
    )
  }
  return (
    <label className={`doc ${state}`}>
      {input}
      <span className="doc-cam"><Camera size={20} /></span>
      <div className="doc-text"><b>{title}</b><span>{sub}</span></div>
    </label>
  )
}
export function DocArt({ kind, size = 'md', avatar = 4 }: { kind: DocKind; size?: 'md' | 'lg' | 'xl'; avatar?: number }) {
  const cls = size === 'md' ? '' : size
  if (kind === 'photo') return <span className={`doc-thumb ${cls}`}><BrandIcon name={`r1c${((avatar - 1) % 5) + 1}` as BrandIconName} size={size === 'md' ? 34 : 54} /></span>
  if (kind === 'bill') return <span className="doc-bill"><i /><i /><i className="s" /><i /><i className="s" /></span>
  return <span className={`doc-id ${cls}`}><i className="ph" /><i className="ln" /><i className="ln s" /><i className="ln" />{size === 'xl' && <i className="ln s" />}</span>
}

/* ------------------------------------------------------------------ decisions */
export function OptionCard({ icon, kind, title, body, checked, onSelect }: { icon: ReactNode; kind: 'ok' | 'wait' | 'rej'; title: string; body: string; checked: boolean; onSelect: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="option" onClick={onSelect}>
      <span className={`option-icon ${kind}`}>{icon}</span>
      <div><b>{title}</b><span>{body}</span></div>
      <span className="radio" />
    </button>
  )
}
export function ReasonChips<K extends string>({ items, value, onToggle, multi = true, label }: { items: { key: K; label: string }[]; value: K[]; onToggle: (k: K) => void; multi?: boolean; label: string }) {
  return (
    <div className="reasons" role={multi ? 'group' : 'radiogroup'} aria-label={label}>
      {items.map((r) => <button key={r.key} type="button" className="reason" aria-pressed={value.includes(r.key)} onClick={() => onToggle(r.key)}>{r.label}</button>)}
    </div>
  )
}

/* ------------------------------------------------------------------ small pieces */
export function Rule({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <div className="rule"><span className={`check-dot ${ok ? '' : 'x'}`}>{ok ? <Check size={13} strokeWidth={3} /> : <X size={13} strokeWidth={3} />}</span><span>{children}</span></div>
}
export function TextField({ label, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="input" aria-invalid={!!error} {...rest} />
      {error && <small>{error}</small>}
    </label>
  )
}
export function StatusChip({ kind, children }: { kind: ChipKind; children: ReactNode }) {
  return <Chip kind={kind} mini icon={false}>{children}</Chip>
}
