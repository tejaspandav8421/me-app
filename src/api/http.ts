/**
 * Starter REST client for your backend. Same interface as the mock, so switching is one line in ./index.ts.
 * Endpoints follow docs/BACKEND-CONTRACT.md. Adjust paths freely; screens never see them.
 *
 *   VITE_API_URL=https://api.example.com npm run dev:her
 */
import { ApiError, type HerApi, type NewComplaint, type NewTicket, type Session } from './types'

const TOKEN_KEY = 's4s.her.token'
const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
const setToken = (t: string | null) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ } }

export function createHttpApi(baseUrl: string): HerApi {
  async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
    let payload: BodyInit | undefined
    if (body instanceof FormData) payload = body
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body) }
    const res = await fetch(`${baseUrl}${path}`, { method, headers, body: payload })
    if (!res.ok) {
      const err = await res.json().catch(() => ({})) as { code?: string; message?: { mr: string; en: string } }
      throw new ApiError(err.code ?? `HTTP_${res.status}`, err.message)
    }
    return res.status === 204 ? (undefined as T) : (res.json() as Promise<T>)
  }
  const get = <T,>(p: string) => req<T>('GET', p)
  const post = <T,>(p: string, b?: unknown) => req<T>('POST', p, b)

  return {
    auth: {
      requestOtp: (phone) => post('/v1/auth/otp', { phone }),
      verifyOtp: async (phone, code) => { const s = await post<Session>('/v1/auth/verify', { phone, code }); setToken(s.token); return s },
      restore: async () => { if (!getToken()) return null; try { return await get<Session>('/v1/me/session') } catch { setToken(null); return null } },
      logout: async () => { try { await post('/v1/auth/logout') } finally { setToken(null) } },
    },
    today: () => get('/v1/me/today'),
    home: {
      weather: () => get('/v1/me/weather'),
      dryBags: () => get('/v1/me/dry-bags'),
      topThree: () => get('/v1/me/top-three'),
      stock: () => get('/v1/me/stock'),
      requestRm: (r) => post('/v1/me/rm-requests', r),
    },
    acknowledgeImprovement: (id) => post(`/v1/me/improvements/${id}/ack`),
    notifications: () => get('/v1/me/notifications'),
    markNotificationsRead: () => post('/v1/me/notifications/read'),
    story: () => get('/v1/me/story'),
    work: {
      range: () => get('/v1/me/work/range'),
      processing: (m) => get(`/v1/me/work/processing?month=${m}`),
      quality: (m) => get(`/v1/me/work/quality?month=${m}`),
      earnings: (m) => get(`/v1/me/work/earnings?month=${m}`),
    },
    loan: () => get('/v1/me/loan'),
    assets: () => get('/v1/me/assets'),
    audits: () => get('/v1/me/audits'),
    audit: (month) => get(`/v1/me/audits/${month.slice(0, 7)}`),
    team: () => get('/v1/me/team'),
    rateVisit: (personId, stars) => post('/v1/me/team/ratings', { personId, stars }),
    learn: {
      state: () => get('/v1/me/learn'),
      module: (id) => get(`/v1/modules/${id}`),
      watched: (videoId) => post(`/v1/videos/${videoId}/watched`),
      submitQuiz: (moduleId, answers) => post(`/v1/modules/${moduleId}/quiz`, { answers }),
      claimGoal: () => post('/v1/me/learn/claim-goal'),
    },
    help: {
      info: () => get('/v1/help'),
      tickets: () => get('/v1/me/tickets'),
      ticket: (id) => get(`/v1/me/tickets/${id}`),
      raise: (t: NewTicket) => {
        const f = new FormData()
        t.issues.forEach((p) => f.append('issues', p)); if (t.details) f.set('details', t.details); f.set('urgency', t.urgency); f.set('voiceSeconds', String(t.voiceSeconds))
        t.photos.forEach((p, i) => f.append('photos', p, `photo-${i + 1}.jpg`))
        if (t.video) f.set('video', t.video, 'video.mp4')
        if (t.voice) f.set('voice', t.voice, 'voice.webm')
        return post('/v1/me/tickets', f)
      },
      complain: (c: NewComplaint) => {
        const f = new FormData()
        f.set('personId', c.personId); f.set('type', c.type); if (c.text) f.set('text', c.text); f.set('voiceSeconds', String(c.voiceSeconds))
        if (c.voice) f.set('voice', c.voice, 'voice.webm')
        return post('/v1/me/complaints', f)
      },
      feedback: (id, value) => post(`/v1/me/tickets/${id}/feedback`, { value }),
    },
    application: () => get('/v1/me/application'),
  }
}
