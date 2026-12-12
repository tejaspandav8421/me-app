/**
 * THE swap point. Screens import `api` from here and nothing else.
 * - No VITE_API_URL → sample data (./mock.ts), so the app runs with no backend.
 * - VITE_API_URL set  → your backend through ./http.ts.
 */
import { mockApi } from './mock'
import { createHttpApi } from './http'
import type { HerApi } from './types'

const url = import.meta.env.VITE_API_URL as string | undefined
const baseApi: HerApi = url ? createHttpApi(url) : mockApi

const toBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result || ''))
    r.onerror = reject
    r.readAsDataURL(blob)
  })

const compressImage = (file: File, maxDim = 1280, quality = 0.75): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })

const authFetch = async (path: string, init?: RequestInit) => {
  const token = localStorage.getItem('token')
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init?.headers || {}) },
  })
  if (!res.ok) throw new Error(`API failed (${res.status})`)
  return res.json()
}

export const api: HerApi = {
  ...baseApi,
  async today() {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/today')
    return baseApi.today()
  },
  home: {
    ...baseApi.home,
    async weather() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/weather')
      return baseApi.home.weather()
    },
    async stock() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/stock')
      return baseApi.home.stock()
    },
    async requestRm(r) {
      if (localStorage.getItem('token') && !url) {
        return authFetch('/api/v1/me/rm-requests', { method: 'POST', body: JSON.stringify(r) })
      }
      return baseApi.home.requestRm(r)
    },
    async dryBags() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/dry-bags')
      return baseApi.home.dryBags()
    },
    async topThree() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/top-three')
      return baseApi.home.topThree()
    },
  },
  work: {
    ...baseApi.work,
    async range() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/work/range')
      return baseApi.work.range()
    },
    async processing(month) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/work/processing?month=${encodeURIComponent(month)}`)
      return baseApi.work.processing(month)
    },
    async quality(month) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/work/quality?month=${encodeURIComponent(month)}`)
      return baseApi.work.quality(month)
    },
    async earnings(month) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/work/earnings?month=${encodeURIComponent(month)}`)
      return baseApi.work.earnings(month)
    },
  },
  async acknowledgeImprovement(id) {
    if (localStorage.getItem('token') && !url) {
      await authFetch(`/api/v1/me/improvements/${encodeURIComponent(id)}/ack`, { method: 'POST' })
      return
    }
    return baseApi.acknowledgeImprovement(id)
  },
  async loan() {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/loan')
    return baseApi.loan()
  },
  async assets() {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/assets')
    return baseApi.assets()
  },
  async audits() {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/audits')
    return baseApi.audits()
  },
  async audit(month) {
    if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/audits/${encodeURIComponent(month.slice(0, 7))}`)
    return baseApi.audit(month)
  },
  async team() {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/team')
    return baseApi.team()
  },
  async rateVisit(personId, stars) {
    if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/team/ratings', { method: 'POST', body: JSON.stringify({ personId, stars }) })
    return baseApi.rateVisit(personId, stars)
  },
  help: {
    ...baseApi.help,
    async tickets() {
      const token = localStorage.getItem('token')
      if (token && !url) {
        const res = await authFetch('/api/maintenance/my-complaints?module_type=ALL')
        const rows = Array.isArray(res?.data) ? res.data : []
        return rows.map((r: Record<string, unknown>) => {
          const techName = String(r.assigned_technician_name || '').trim()
          const initials = techName ? techName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : ''
          const stage = r.is_resolved || r.is_visit_done ? 4 : techName ? 2 : 1
          if (r.module_type === 'complaint') {
            const roleCode = /\b(fc)\b/i.test(String(r.equipment_name || '')) ? 'FC' : /\b(cm)\b/i.test(String(r.equipment_name || '')) ? 'CM' : 'FE'
            const personLabel = String(r.equipment_name || roleCode)
            return {
              kind: 'complaint' as const,
              id: String(r.ticket_id || r.id),
              about: { name: { mr: personLabel, en: personLabel }, role: { mr: roleCode, en: roleCode }, roleCode },
              type: String(r.equipment_id || 'other').split(',')[0].trim() || 'other',
              text: String(r.description || ''),
              media: { photos: r.photo_url ? 1 : 0, voiceSeconds: r.voice_url ? 1 : 0 },
              stage: r.is_resolved ? 3 : (r.is_visit_done || techName) ? 2 : 1,
              createdAt: String(r.created_at || new Date().toISOString()),
            }
          }
          return {
            kind: 'maintenance' as const,
            id: String(r.ticket_id || r.id),
            issues: String(r.equipment_id || 'other').split(',').map((s: string) => s.trim()).filter(Boolean),
            details: String(r.description || ''),
            urgency: (r.urgency === 'stopped' ? 'stopped' : 'working') as 'stopped' | 'working',
            stage,
            createdAt: String(r.created_at || new Date().toISOString()),
            technician: techName ? { name: { mr: techName, en: techName }, phone: String(r.assigned_technician_phone || ''), initials } : undefined,
            visit: r.scheduled_visit_date ? { date: String(r.scheduled_visit_date), slot: { mr: String(r.scheduled_visit_time || '—'), en: String(r.scheduled_visit_time || '—') } } : undefined,
            feedback: r.is_resolved ? 'fixed' : r.revisit_requested ? 'problem' : undefined,
          }
        })
      }
      return baseApi.help.tickets()
    },
    async complain(c) {
      const token = localStorage.getItem('token')
      if (token && !url) {
        let photo_url: string | undefined
        let voice_url: string | undefined
        if (c.photo) {
          try {
            const photo_base64 = await compressImage(c.photo)
            const r = await authFetch('/api/maintenance/upload-photo', {
              method: 'POST',
              body: JSON.stringify({ photo_base64, filename: c.photo.name || 'complaint.jpg' }),
            })
            photo_url = r?.s3_key || r?.url
          } catch { /* continue without photo */ }
        }
        if (c.voice) {
          try {
            const audio_base64 = await toBase64(c.voice)
            const r = await authFetch('/api/maintenance/upload-audio', {
              method: 'POST',
              body: JSON.stringify({ audio_base64, filename: 'voice_note.webm' }),
            })
            voice_url = r?.s3_key || r?.url
          } catch { /* continue without voice */ }
        }
        const res = await authFetch('/api/maintenance/complaints', {
          method: 'POST',
          body: JSON.stringify({
            equipment_id: c.type || 'other',
            equipment_name: (c as { personName?: string }).personName || c.personId || 'fe',
            description: c.text || '',
            urgency: 'can_work',
            photo_url,
            voice_url,
            module_type: 'complaint',
          }),
        })
        const created = res?.data || res
        return {
          kind: 'complaint' as const,
          id: created?.ticket_id || String(created?.id || 'C-NEW'),
          about: 'fe' as const,
          reason: c.type,
          details: c.text || '',
          stage: 1,
          createdAt: new Date().toISOString(),
        }
      }
      return baseApi.help.complain(c)
    },
    async feedback(id, value) {
      const token = localStorage.getItem('token')
      if (token && !url) {
        await authFetch(`/api/maintenance/complaints/${encodeURIComponent(id)}/resolve`, {
          method: 'PATCH',
          body: JSON.stringify({ is_resolved: value === 'fixed' }),
        })
        return
      }
      return baseApi.help.feedback(id, value)
    },
    async raise(t) {
      const token = localStorage.getItem('token')
      if (token && !url) {
        let photo_url: string | undefined
        let voice_url: string | undefined
        if (t.photos?.[0]) {
          try {
            const photo_base64 = await compressImage(t.photos[0])
            const r = await authFetch('/api/maintenance/upload-photo', {
              method: 'POST',
              body: JSON.stringify({ photo_base64, filename: t.photos[0].name || 'complaint.jpg' }),
            })
            photo_url = r?.s3_key || r?.url
          } catch { /* continue without photo if upload fails */ }
        }
        if (t.voice) {
          try {
            const audio_base64 = await toBase64(t.voice)
            const r = await authFetch('/api/maintenance/upload-audio', {
              method: 'POST',
              body: JSON.stringify({ audio_base64, filename: 'voice_note.webm' }),
            })
            voice_url = r?.s3_key || r?.url
          } catch { /* continue without voice if upload fails */ }
        }
        const res = await authFetch('/api/maintenance/complaints', {
          method: 'POST',
          body: JSON.stringify({
            equipment_id: t.issues[0] || 'other',
            equipment_name: t.issues.join(', '),
            description: t.details || '',
            urgency: t.urgency === 'stopped' ? 'stopped' : 'can_work',
            photo_url,
            voice_url,
            module_type: 'dcm',
          }),
        })
        const created = res?.data || res
        return { ...(await baseApi.help.raise(t)), id: created?.ticket_id || String(created?.id || 'C-NEW') }
      }
      return baseApi.help.raise(t)
    },
  },
  learn: {
    ...baseApi.learn,
    async state() {
      if (localStorage.getItem('token') && !url) return authFetch('/api/v1/me/learn')
      return baseApi.learn.state()
    },
    async module(id) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/learn/modules/${id}`)
      return baseApi.learn.module(id)
    },
    async watched(videoId) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/learn/videos/${encodeURIComponent(videoId)}/watched`, { method: 'POST' })
      return baseApi.learn.watched(videoId)
    },
    async submitQuiz(moduleId, answers) {
      if (localStorage.getItem('token') && !url) return authFetch(`/api/v1/me/learn/modules/${moduleId}/quiz`, { method: 'POST', body: JSON.stringify({ answers }) })
      return baseApi.learn.submitQuiz(moduleId, answers)
    },
  },
  async story() {
    const token = localStorage.getItem('token')
    if (token && !url) {
      const res = await fetch('/api/lms/me/story', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Story API failed (${res.status})`)
      const data = await res.json()
      const today = data.date || new Date().toISOString().slice(0, 10)
      const q = data.quality || {}
      const g = (v: unknown) => (v && typeof v === 'object' ? (v as { grade?: string }).grade || 'B' : v || 'B')
      return {
        ...data,
        quality: { ...q, moisture: g(q.moisture), color: g(q.color), size: g(q.size), sfgKg: q.sfgKg ?? 0 },
        earnings: data.earnings || { from: `${today.slice(0, 8)}01`, to: today, year: Number(today.slice(0, 4)), mtdNet: 0, mtdDeduction: 0, ytdNet: 0, ytdDeduction: 0 },
        learning: data.learning || {
          reel: { id: data.reel?.id || '1', moduleId: String(data.reel?.module_id || '1'), title: { mr: data.reel?.title_mr || data.reel?.title || '', en: data.reel?.title || '' }, seconds: data.reel?.seconds || 60, xp: data.reel?.xp_reward || 50 },
          module: { id: String(data.reel?.module_id || '1'), name: { mr: data.reel?.module_name_mr || data.reel?.module_name || '', en: data.reel?.module_name || '' }, videos: 1, watched: 0 },
          modulesTotal: 1, top: [], me: { id: 'me', name: { mr: 'Member', en: 'Member' }, initials: 'ME', modulesDone: 0, quizPct: 0, rank: 1, rankOf: 1 }, week: [false, false, false, false, false, false, (data.streak || 0) > 0],
        },
        visit: data.visit?.person ? { ...data.visit, person: { ...data.visit.person, avatar: data.visit.person.avatar || 'm1' } } : {
          date: data.visit?.date || today,
          slot: data.visit?.slot || '10:00 AM',
          time: data.visit?.time || '10:00',
          person: {
            id: 'fe',
            name: { mr: data.visit?.fe?.name || 'S4S Field Executive', en: data.visit?.fe?.name || 'S4S Field Executive' },
            role: { mr: data.visit?.fe?.role || 'Field Executive', en: data.visit?.fe?.role || 'Field Executive' },
            roleCode: 'FE',
            avatar: 'm1',
            phone: data.visit?.fe?.phone || '',
          },
        },
      }
    }
    return baseApi.story()
  },
}
export const usingMock = !url
export * from './types'
