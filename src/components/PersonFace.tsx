import { Avatar, ManAvatar } from '@s4s/ui'
import type { Person } from '@/api'

const SHADES = { FE: 'var(--color-charcoal)', FC: 'var(--color-grey)', CM: 'var(--color-green-text)' } as const

/**
 * A person's face: their photo, else their S4S avatar (V4: m1–m3 men, w1–w5 women), else initials on their role's shade.
 * FE, FC and CM use the man avatars in the sample data.
 */
export function PersonFace({ p, size = 48, ring }: { p: Pick<Person, 'initials' | 'roleCode' | 'avatar' | 'photoUrl'>; size?: number; ring?: boolean }) {
  const shadow = ring ? '0 0 0 3px #fff, 0 0 0 5px var(--color-green)' : undefined
  if (p.photoUrl) return <img src={p.photoUrl} alt="" className="face" style={{ width: size, height: size, borderRadius: size / 2, objectFit: 'cover', boxShadow: shadow }} />
  if (p.avatar) {
    const n = Number(p.avatar.slice(1))
    return <span className="person-face" style={{ display: 'inline-flex', borderRadius: size / 2, boxShadow: shadow, flex: 'none' }}>{p.avatar[0] === 'm' ? <ManAvatar i={n} size={size} /> : <Avatar i={n} size={size} />}</span>
  }
  return <span className="face" style={{ width: size, height: size, fontSize: Math.round(size * 0.32), background: SHADES[p.roleCode], color: '#fff', boxShadow: shadow }}>{p.initials}</span>
}
