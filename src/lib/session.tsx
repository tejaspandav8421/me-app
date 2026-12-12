import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Splash, maskPhone } from '@s4s/ui'
import { api, type Member, type Session } from '@/api'

type Ctx = { member: Member | null; ready: boolean; signIn: (s: Session) => void; signOut: () => Promise<void> }
const SessionCtx = createContext<Ctx | null>(null)

/** Her team creates the account; she signs in with her registered mobile number + OTP. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const user = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null') || {} } catch { return {} } })()
  const logout = async () => { localStorage.removeItem('token'); localStorage.removeItem('user') }
  const [member, setMember] = useState<Member | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let active = true
    const toMember = (p: Record<string, any> | null) => {
      const d = p?.me_details || p
      const name = d?.name || user.name || user.username || 'Member'
      const village = d?.village_name || d?.village || user.village_name || ''
      const subcluster = d?.subcluster_name || d?.sub_cluster_name || user.subcluster_name || ''
      const cluster = d?.cluster_name || d?.cluster || user.cluster_name || ''
      const group = d?.dcm_name || d?.group_name || cluster || 'DCM'
      const phone = d?.phone || user.phone || ''
      return {
        id: String(d?.id || user.id || 'me'),
        name: { mr: name, en: name },
        callName: { mr: name.split(' ')[0], en: name.split(' ')[0] },
        role: { mr: 'सूक्ष्म उद्योजक', en: 'Micro-Entrepreneur' },
        groupName: { mr: group, en: group },
        village: { mr: village, en: village },
        subcluster: { mr: subcluster, en: subcluster },
        cluster: { mr: cluster, en: cluster },
        isLeader: Boolean(d?.is_leader ?? user?.is_leader),
        meCode: p?.me_code || p?.username || user.username || '',
        groupCode: p?.group_code || p?.dcm_code || '',
        phone,
        phoneMasked: maskPhone(phone),
        joinedOn: (p?.created_at || new Date().toISOString()).slice(0, 10),
        avatar: 0,
        status: 'live',
      } as Member
    }
    setMember(toMember(null))
    setReady(true)
    const token = localStorage.getItem('token')
    if (token) {
      fetch('/api/lms/me/profile', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((p) => { if (active && p) setMember(toMember(p)) })
        .catch(() => {})
    }
    return () => { active = false }
  }, [user])
  const signIn = useCallback((s: Session) => setMember(s.member), [])
  const signOut = useCallback(async () => {
    await api.auth.logout()
    logout()
    setMember(null)
    window.location.replace('/login')
  }, [logout])
  return <SessionCtx.Provider value={{ member, ready, signIn, signOut }}>{children}</SessionCtx.Provider>
}
export function useSession() {
  const v = useContext(SessionCtx)
  if (!v) throw new Error('useSession outside SessionProvider')
  return v
}

/** Signed in? Live members see everything; members still onboarding see only "My application" and the profile. */
export function RequireMember({ children }: { children: ReactNode }) {
  const { member, ready } = useSession()
  const { pathname } = useLocation()
  if (!ready) return <Splash />
  if (!member) return <Navigate to="/login" replace />
  if (member.status === 'onboarding' && !['/application', '/profile'].includes(pathname)) return <Navigate to="/application" replace />
  return <>{children}</>
}

/** Morning story once a day. */
const STORY_KEY = 's4s.her.storySeen'
export const storySeenOn = () => { try { return localStorage.getItem(STORY_KEY) } catch { return null } }
export const markStorySeen = (day: string) => { try { localStorage.setItem(STORY_KEY, day) } catch { /* ignore */ } }
