import type { ReactNode } from 'react'

/** Home card heading: a small icon, a title (V4: and an optional line under it), and something on the right (Listen). */
export function CardHead({ icon, title, sub, right }: { icon: ReactNode; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="home-head">
      <span className="hh-icon">{icon}</span>
      <span className="grow" style={{ minWidth: 0 }}><b style={{ display: 'block' }}>{title}</b>{sub && <span className="hh-sub">{sub}</span>}</span>
      {right}
    </div>
  )
}
