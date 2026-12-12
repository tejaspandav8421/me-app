/**
 * Sample backend for the her app. Same shapes your real API returns (./types.ts).
 * Keeps a little state in memory (and in localStorage so a refresh keeps the demo where it was).
 * The demo clock is pinned to Friday 23 Oct 2026; work data runs to Thursday 22 Oct (the "Recent" day).
 *
 * Demo logins:  98765 43210 → Rohini tai (live ME)   ·   98765 00002 → Kalpana (still onboarding)   ·   OTP 123456
 */
import { addDays, bi, daysInMonth, type Bi } from '@s4s/ui'
import {
  ApiError,
  type AppNotification, type Application, type Assets, type AuditPhoto, type AuditRating, type AuditSection, type AuditSummary, type Badge, type BoardRow, type CommodityGrades, type CropEarnings, type CropFlow,
  type CropKey, type CropProcessing, type CropQuality, type CropTotals, type DryBags, type EarningsMonth, type Grade, type HerApi, type Improvement, type LearnState, type Loan,
  type MaintenanceTicket, type Member, type ModuleDetail, type ModuleInfo, type NewComplaint, type NewTicket, type Person, type PersonComplaint, type ProcessingDay, type ProcessingMonth,
  type QualityMonth, type QualitySlot, type QuizQuestion, type QuizResult, type RmRequest, type RmStatus, type Session, type ShedStock, type Story, type TeamInfo, type Ticket, type TopThree,
  type Tri, type Weather, type WorkPlaceAudit,
} from './types'

/** The app's clock (Friday 23 Oct 2026). Work data runs to yesterday: Thu 22 Oct is the "Recent" day. */
export const TODAY = '2026-10-23'
const LAST_DATA = '2026-10-22'
/** Sep 2025 (her first month) → Oct 2026. */
const MONTHS = ['2025-09-01', '2025-10-01', '2025-11-01', '2025-12-01', '2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01']
const KG = [520, 700, 760, 690, 820, 900, 1010, 950, 980, 760, 610, 1040, 960, 1020]
const GRADE: Grade[] = ['B', 'B', 'A', 'B', 'B', 'A', 'A', 'B', 'A', 'B', 'B', 'A', 'A', 'B']
const EARN = [3100, 4200, 4500, 4100, 5000, 5500, 6300, 6000, 5800, 4400, 3500, 6300, 5700, 6240]
const WASTE = [4.6, 4.3, 4.1, 4.2, 4.0, 3.8, 3.6, 3.9, 3.9, 4.2, 4.4, 3.5, 3.7, 3.6]
/** V3: month quality score (0–100). A ≥ 85, B ≥ 70. */
const QS = [78, 80, 87, 76, 79, 88, 90, 81, 89, 77, 75, 91, 88, 82]
const REEL_XP = 50
const WASTE_LIMIT = 4.5
const OCT = MONTHS.length - 1

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms))
const r1 = (n: number) => Math.round(n * 10) / 10
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/* ------------------------------------------------------------------ members */
const ROHINI: Member = {
  id: 'm-0816', meCode: 'ME-0816', name: bi('रोहिणी काळे', 'Rohini Kale'), callName: bi('रोहिणी ताई', 'Rohini Tai'),
  village: bi('पाचोड', 'Pachod'), groupName: bi('पाचोड-2', 'Pachod-2'), role: bi('गट प्रमुख', 'Group leader'),
  phoneMasked: '98••• ••210', avatar: 4, status: 'live', joinedOn: '2025-08-14', groupCode: 'GRP-PAC-PAI-JUL25-02',
}
const KALPANA: Member = {
  id: 'm-cand-5', meCode: '—', name: bi('कल्पना काळे', 'Kalpana Kale'), callName: bi('कल्पना ताई', 'Kalpana Tai'),
  village: bi('वाल्हा', 'Walha'), groupName: bi('वाल्हा गट', 'Walha group'), role: bi('सदस्य', 'Member'),
  phoneMasked: '98••• ••002', avatar: 5, status: 'onboarding', joinedOn: '2026-10-02', groupCode: 'GRP-WAL-BAD-OCT26-02',
}
const PHONES: Record<string, Member> = { '9876543210': ROHINI, '9876500002': KALPANA }

/* ------------------------------------------------------------------ persisted demo state */
type State = {
  session: Session | null
  /** Improvement ids she tapped "Got it" on. */
  acks: string[]
  notificationsRead: boolean
  ratings: Record<string, number>
  xp: number; todayDone: number; goalClaimed: boolean
  /** V4: videos watched to the end, and the best quiz score per module (right answers). */
  doneVideos: string[]; quizBest: Record<number, number>
  tickets: Ticket[]
  rmRequest: RmRequest | null
}
const KEY = 's4s.her.mock.v7'
const initial = (): State => ({
  session: null, acks: [], notificationsRead: false, ratings: {},
  xp: 680, todayDone: 0, goalClaimed: false, doneVideos: ['r-start', 'r-load'], quizBest: { 1: 3, 2: 3 }, rmRequest: null,
  tickets: [{
    kind: 'maintenance', id: 'T-2381', issues: ['fbd-fan'], urgency: 'working', createdAt: '2026-10-12T09:40:00+05:30', stage: 4,
    technician: { name: bi('सचिन काळे', 'Sachin Kale'), initials: 'SK', phone: '9876500011' },
    visit: { date: '2026-10-14', slot: bi('सकाळी', 'morning') }, media: { photos: 2, video: false, voiceSeconds: 12 },
  }, {
    kind: 'complaint', id: 'C-1031', about: { personId: 'fc', name: bi('राहुल पवार', 'Rahul Pawar'), roleCode: 'FC' }, type: 'payment_delay',
    text: 'सप्टेंबरचे पेमेंट उशिरा आले.', createdAt: '2026-10-03T18:20:00+05:30', stage: 3, media: { photos: 0, video: false, voiceSeconds: 0 },
    resolution: bi('पेमेंट 6 ऑक्टो ला जमा झाले. पुढे वेळेवर होईल.', 'The payment was credited on 6 Oct and will be on time from now.'),
  }],
})
let S: State = (() => { try { const v = localStorage.getItem(KEY); return v ? { ...initial(), ...JSON.parse(v) } : initial() } catch { return initial() } })()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* ignore */ } }
/** Used by Profile → "Reset demo data". */
export const resetMock = () => { S = initial(); save() }

/* ------------------------------------------------------------------ work data, generated once and deterministic */
const iso = (m: string, d: number) => `${m.slice(0, 8)}${String(d).padStart(2, '0')}`
const range = (m: string) => {
  const last = m === MONTHS[OCT] ? Number(LAST_DATA.slice(8)) : daysInMonth(m)
  return { from: m, to: iso(m, last), last }
}
/** October as in the designs: days off split into RM idle (yellow) and no RM (red). */
const OCT_IDLE = new Set([4, 11, 18])
const OCT_NONE = new Set([7, 20])
/** V3: a day off because of rain. */
const OCT_WEATHER = new Set([14])
const FIXED: Record<string, { crop: CropKey; rmInKg: number; rmProcessedKg: number; sfgDispatchKg: number }[]> = {
  '2026-10-22': [{ crop: 'onion', rmInKg: 40, rmProcessedKg: 38.8, sfgDispatchKg: 4.6 }, { crop: 'ginger', rmInKg: 25, rmProcessedKg: 24.0, sfgDispatchKg: 2.8 }],
}

function buildProcessingMonth(mi: number) {
  const m = MONTHS[mi]
  const { from, to, last } = range(m)
  const rand = rng(1000 + mi)
  const status: { date: string; rm: RmStatus; w: number; ginger: boolean }[] = []
  for (let d = 1; d <= last; d++) {
    const date = iso(m, d)
    const dow = new Date(date + 'T00:00:00Z').getUTCDay()
    let rm: RmStatus = 'processed'
    if (mi === OCT) rm = OCT_IDLE.has(d) ? 'idle' : OCT_NONE.has(d) ? 'none' : OCT_WEATHER.has(d) ? 'weather' : 'processed'
    else if (dow === 0 || rand() < 0.14) rm = rand() < 0.5 ? 'idle' : 'none'
    if (mi !== OCT && rm === 'none' && [5, 6, 7, 8, 9].includes(Number(m.slice(5, 7))) && d % 3 === 0) rm = 'weather'
    status.push({ date, rm, w: 0.7 + rand() * 0.6, ginger: rand() < 0.6 || !!FIXED[date] })
  }
  const work = status.filter((x) => x.rm === 'processed')
  const fixedKg = work.reduce((a, x) => a + (FIXED[x.date]?.reduce((b, c) => b + c.rmProcessedKg, 0) ?? 0), 0)
  const free = work.filter((x) => !FIXED[x.date])
  const sumW = free.reduce((a, x) => a + x.w, 0)
  let left = r1(KG[mi] - fixedKg)
  const raw = new Map<string, { crop: CropKey; p: number; w: number }[]>()
  free.forEach((x, i) => {
    const p = i === free.length - 1 ? left : r1(((KG[mi] - fixedKg) * x.w) / sumW)
    left = r1(left - p)
    raw.set(x.date, x.ginger
      ? [{ crop: 'onion', p: r1(p * 0.62), w: 2.8 + rand() * 1.3 }, { crop: 'ginger', p: r1(p - r1(p * 0.62)), w: 3.4 + rand() * 1.3 }]
      : [{ crop: 'onion', p, w: 2.8 + rand() * 1.3 }])
  })
  // shift wastage so the month lands on its target
  const fixedIn = work.reduce((a, x) => a + (FIXED[x.date]?.reduce((b, c) => b + c.rmInKg, 0) ?? 0), 0)
  const target = WASTE[mi] / 100
  let delta = 0
  for (let k = 0; k < 30; k++) {
    let inSum = fixedIn, outSum = fixedKg
    raw.forEach((cs) => cs.forEach((c) => { inSum += c.p / (1 - (c.w / 100 + delta)); outSum += c.p }))
    delta += (target - (inSum - outSum) / inSum) * 0.9
  }
  // walk the month day by day so stock carries over: opening + inward − taken in = closing
  const stock: Record<CropKey, number> = { onion: r1(rand() * 8), ginger: 0, garlic: 0 }
  const days: ProcessingDay[] = status.map((x, i) => {
    const next = status[i + 1]
    if (x.rm === 'none') { stock.onion = 0; stock.ginger = 0; return { date: x.date, rm: 'none', crops: [] } }
    if (x.rm === 'weather') return { date: x.date, rm: 'weather', crops: [] }
    if (x.rm === 'idle') {
      const inward = r1(14 + rand() * 18)
      stock.onion = r1(stock.onion + inward)
      return { date: x.date, rm: 'idle', crops: [] }
    }
    const base = FIXED[x.date]?.map((c) => ({ crop: c.crop, rmIn: c.rmInKg, p: c.rmProcessedKg, sfg: c.sfgDispatchKg }))
      ?? raw.get(x.date)!.map((c) => { const w = Math.max(1.5, c.w + delta * 100); return { crop: c.crop, rmIn: r1(c.p / (1 - w / 100)), p: c.p, sfg: r1(c.p * 0.118) } })
    const crops: CropProcessing[] = base.map((c) => {
      const opening = stock[c.crop]
      const keep = next && next.rm === 'processed' && rand() < 0.35 ? r1(2 + rand() * 6) : 0
      const inward = Math.max(0, r1(c.rmIn - opening + keep))
      const closing = r1(opening + inward - c.rmIn)
      stock[c.crop] = closing
      return { crop: c.crop, openingKg: opening, inwardKg: inward, rmInKg: c.rmIn, rmProcessedKg: c.p, sfgDispatchKg: c.sfg, closingKg: closing, wastagePct: r1(((c.rmIn - c.p) / c.rmIn) * 100) }
    })
    return { date: x.date, rm: 'processed', crops }
  })
  return { month: m, from, to, days }
}

/** Per-crop totals over a list of days. */
function totals(days: ProcessingDay[]): CropTotals[] {
  const out = new Map<CropKey, CropTotals>()
  const firstSeen = new Map<CropKey, number>()
  for (const d of days) for (const c of d.crops) {
    const t = out.get(c.crop)
    if (!t) { out.set(c.crop, { ...c }); firstSeen.set(c.crop, c.openingKg); continue }
    t.inwardKg = r1(t.inwardKg + c.inwardKg); t.rmInKg = r1(t.rmInKg + c.rmInKg); t.rmProcessedKg = r1(t.rmProcessedKg + c.rmProcessedKg)
    t.sfgDispatchKg = r1(t.sfgDispatchKg + c.sfgDispatchKg); t.closingKg = c.closingKg
  }
  return [...out.values()].map((t) => ({ ...t, openingKg: firstSeen.get(t.crop) ?? 0, wastagePct: r1(((t.rmInKg - t.rmProcessedKg) / t.rmInKg) * 100) }))
}
const sumBlock = (days: ProcessingDay[]) => {
  const all = days.flatMap((d) => d.crops)
  const inSum = all.reduce((a, c) => a + c.rmInKg, 0)
  const out = all.reduce((a, c) => a + c.rmProcessedKg, 0)
  return { processedKg: r1(out), wastagePct: inSum ? r1(((inSum - out) / inSum) * 100) : 0, daysProcessed: days.filter((d) => d.rm === 'processed').length, sfgDispatchKg: r1(all.reduce((a, c) => a + c.sfgDispatchKg, 0)) }
}

const PROC_RAW = MONTHS.map((_, i) => buildProcessingMonth(i))
function processingMonth(mi: number): ProcessingMonth {
  const pm = PROC_RAW[mi]
  const year = pm.month.slice(0, 4)
  const ytdDays = PROC_RAW.slice(0, mi + 1).filter((x) => x.month.startsWith(year)).flatMap((x) => x.days)
  const b = sumBlock(pm.days)
  const y = sumBlock(ytdDays)
  return {
    month: pm.month, from: pm.from, to: pm.to, processedKg: b.processedKg, wastagePct: b.wastagePct, daysProcessed: b.daysProcessed,
    daysRmPresent: pm.days.filter((d) => d.rm !== 'none').length, wastageLimitPct: WASTE_LIMIT, days: pm.days, mtd: totals(pm.days),
    ytd: { from: `${year}-01-01`, to: pm.to, processedKg: y.processedKg, wastagePct: y.wastagePct, daysProcessed: y.daysProcessed, crops: totals(ytdDays) },
  }
}

/* quality */
const wetFor = (g: Grade, rand: () => number) => (g === 'A' ? Math.round(rand()) : g === 'B' ? 3 + Math.floor(rand() * 3) : 6 + Math.floor(rand() * 3))
const moistIssue = (bags: number, wet: number): Bi => bi(`तुमच्या ${bags} पैकी ${wet} बॅगमध्ये ओलावा जास्त आहे, त्यामुळे गुणवत्ता कमी होते.`, `${wet} of your ${bags} bags have too much moisture, which lowers the quality.`)
const DRY_REC = bi('SFG कुरकुरीत होईपर्यंत वाळवा.', 'Dry the SFG until it is crisp.')
const GOOD_REC = bi('छान! असेच वाळवत राहा.', 'Well done! Keep drying the same way.')
/** Bags per grade: moist bags go to B, the worst of them to C. */
const split = (bags: number, wet: number, g: Grade) => {
  const c = g === 'A' ? 0 : wet >= 5 ? 2 : wet >= 3 ? 1 : 0
  const b = g === 'A' ? wet : Math.max(wet - c, Math.ceil(bags * 0.3))
  return { a: Math.max(0, bags - b - c), b, c }
}
const moistureOf = (bags: number, wet: number): Grade => (wet <= 1 ? 'A' : wet / bags <= 0.4 ? 'B' : 'C')
function cropQ(crop: CropKey, grade: Grade, bags: number, wet: number, rand: () => number, extra: Partial<CropQuality> = {}): CropQuality {
  return {
    crop, grade, bags, wetBags: wet, bagsByGrade: split(bags, wet, grade),
    moisture: moistureOf(bags, wet), color: grade === 'A' ? 'A' : rand() < 0.6 ? 'A' : 'B', size: grade === 'A' ? (rand() < 0.8 ? 'A' : 'B') : 'B',
    issue: wet > 1 ? moistIssue(bags, wet) : undefined, recommendation: wet > 1 ? DRY_REC : GOOD_REC, ...extra,
  }
}
const scoreFor = (g: Grade, r: () => number) => r1(g === 'A' ? 85 + r() * 8 : g === 'B' ? 72 + r() * 11 : 62 + r() * 6)
function buildSlots(mi: number): QualitySlot[] {
  const m = MONTHS[mi]
  const rand = rng(2000 + mi)
  const srand = rng(3000 + mi)
  const pattern: [string, Grade][] = mi === OCT ? [['03', 'B'], ['06', 'A'], ['10', 'B'], ['13', 'B'], ['17', 'A'], ['21', 'B']] : []
  if (mi !== OCT) {
    const last = daysInMonth(m)
    for (let d = 3; d <= last; d += 3 + Math.floor(rand() * 2)) pattern.push([String(d).padStart(2, '0'), rand() < (GRADE[mi] === 'A' ? 0.7 : 0.35) ? 'A' : 'B'])
    if (GRADE[mi] === 'B' && pattern.length > 2) pattern[1][1] = 'C'
  }
  return pattern.map(([d, g]) => {
    const date = `${m.slice(0, 8)}${d}`
    let crops: CropQuality[]
    if (date === '2026-10-21') {
      crops = [
        { crop: 'onion', grade: 'B', bags: 10, wetBags: 5, bagsByGrade: { a: 3, b: 5, c: 2 }, moisture: 'B', color: 'A', size: 'B', issue: moistIssue(10, 5), recommendation: DRY_REC },
        { crop: 'ginger', grade: 'B', bags: 6, wetBags: 0, bagsByGrade: { a: 2, b: 4, c: 0 }, moisture: 'A', color: 'B', size: 'B', issue: bi('आल्यात कीटक आढळले.', 'Insects were found in the ginger.'), recommendation: bi('तुमचा परिसर स्वच्छ ठेवा आणि ट्रे झाकून ठेवा.', 'Keep your premises clean and the trays covered.') },
      ]
    } else {
      const gg: Grade = g === 'C' ? 'B' : rand() < 0.5 ? g : g === 'A' ? 'B' : 'A'
      crops = [cropQ('onion', g, 10, Math.min(9, wetFor(g, rand)), rand), cropQ('ginger', gg, 6, Math.min(6, wetFor(gg, rand)), rand)]
    }
    return { id: `slot-${date}`, date, grade: g, score: date === '2026-10-21' ? 78.4 : scoreFor(g, srand), crops }
  })
}
const SLOTS = MONTHS.map((_, i) => buildSlots(i))
const commodity = (slots: QualitySlot[]): CommodityGrades[] => {
  const m = new Map<CropKey, CommodityGrades>()
  for (const s of slots) for (const c of s.crops) {
    const t = m.get(c.crop) ?? { crop: c.crop, a: 0, b: 0, c: 0 }
    t.a += c.bagsByGrade.a; t.b += c.bagsByGrade.b; t.c += c.bagsByGrade.c
    m.set(c.crop, t)
  }
  return [...m.values()]
}
/** The 21 Oct ginger slot had insects; every other non-A crop was moist. */
const HOME_IMPROVEMENT = 'imp-2026-10-21-ginger'
const INSECTS = bi('त्यात कीटक आढळले, म्हणून तुमचा परिसर स्वच्छ ठेवा.', 'Insects were found in it, so keep your premises clean.')
/** One card per crop that missed grade A in a slot, newest first. */
function improvementsOf(slots: QualitySlot[]): Improvement[] {
  return [...slots].reverse().flatMap((sl) => sl.crops.filter((c) => c.grade !== 'A').map((c): Improvement => {
    const id = `imp-${sl.date}-${c.crop}`
    const insects = id === HOME_IMPROVEMENT
    return {
      id, crop: c.crop, date: sl.date, grade: c.grade,
      issue: insects ? bi('आल्यात कीटक आढळले', 'Insects found in the ginger') : bi(`${c.bags} पैकी ${c.wetBags} बॅग ओलसर`, `${c.wetBags} of ${c.bags} bags were moist`),
      message: insects ? INSECTS : bi('SFG कुरकुरीत होईपर्यंत वाळवा, मग बॅग भरा.', 'Dry the SFG until it is crisp, then fill the bags.'),
      reelId: insects ? 'r-clean' : 'r-crisp', reelSeconds: 30, acknowledged: S.acks.includes(id),
    }
  }))
}
const gradeOf = (rows: CommodityGrades[]): Grade => { const a = rows.reduce((x, r) => x + r.a, 0), all = rows.reduce((x, r) => x + r.a + r.b + r.c, 0); return a / all >= 0.6 ? 'A' : a / all >= 0.35 ? 'B' : 'C' }
function qualityMonth(mi: number): QualityMonth {
  const m = MONTHS[mi]
  const { from, to } = range(m)
  const year = m.slice(0, 4)
  const ytdSlots = SLOTS.slice(0, mi + 1).filter((_, i) => MONTHS[i].startsWith(year)).flat()
  const ytd = commodity(ytdSlots)
  return {
    month: m, from, to, grade: GRADE[mi], rank: mi === OCT ? 5 : 2 + ((mi * 7) % 8), rankOf: 24, score: QS[mi], slots: SLOTS[mi], improvements: improvementsOf(SLOTS[mi]), mtd: commodity(SLOTS[mi]),
    trend: MONTHS.slice(Math.max(0, mi - 5), mi + 1).map((month, k) => ({ month, score: QS[Math.max(0, mi - 5) + k], grade: GRADE[Math.max(0, mi - 5) + k] })),
    ytd: { from: `${year}-01-01`, to, grade: gradeOf(ytd), rank: mi === OCT ? 4 : 3 + (mi % 5), rankOf: 24, crops: ytd },
  }
}

/* earnings */
function buildEarnings(mi: number): EarningsMonth {
  const m = MONTHS[mi]
  const { from, to } = range(m)
  let crops: CropEarnings[]
  if (mi === OCT) {
    crops = [
      { crop: 'onion', kg: 640, processing: 3200, electricity: 260, quality: 320, deduction: 220, deductionNote: bi('कांद्याच्या 5 बॅग ओलसर', '5 onion bags were moist') },
      { crop: 'ginger', kg: 380, processing: 2280, electricity: 160, quality: 240, deduction: 0 },
    ]
  } else {
    const part = (total: number, kg: number, b: boolean, crop: CropKey): CropEarnings => {
      const electricity = Math.round(total * 0.067 / 10) * 10
      const quality = Math.round(total * (b ? 0.07 : 0.11) / 10) * 10
      const deduction = b ? Math.round(total * 0.035 / 10) * 10 : 0
      return { crop, kg, electricity, quality, deduction, processing: total - electricity - quality + deduction, deductionNote: deduction ? bi('काही बॅग ओलसर', 'Some bags were moist') : undefined }
    }
    const b = GRADE[mi] !== 'A'
    const onion = Math.round(EARN[mi] * 0.57 / 10) * 10
    crops = [part(onion, Math.round(KG[mi] * 0.63), b, 'onion'), part(EARN[mi] - onion, KG[mi] - Math.round(KG[mi] * 0.63), b, 'ginger')]
  }
  const ytd = EARN.slice(0, mi + 1).filter((_, i) => MONTHS[i].startsWith(m.slice(0, 4))).reduce((a, x) => a + x, 0)
  const trend = MONTHS.slice(Math.max(0, mi - 5), mi + 1).map((month, k) => ({ month, net: EARN[Math.max(0, mi - 5) + k] }))
  return { month: m, from, to, kgProcessed: KG[mi], yearToDate: ytd, crops, trend }
}
const EARNS = MONTHS.map((_, i) => buildEarnings(i))
const monthIndex = (m: string) => { const i = MONTHS.indexOf(m); if (i < 0) throw new ApiError('NO_DATA', bi('या महिन्याची माहिती नाही', 'No data for this month')); return i }

/* ------------------------------------------------------------------ people, loan, learning */
const PEOPLE: Person[] = [
  { id: 'fe', roleCode: 'FE', avatar: 'm1', name: bi('प्रकाश शिंदे', 'Prakash Shinde'), short: bi('प्रकाश', 'Prakash'), initials: 'PS', role: bi('फील्ड एक्झिक्युटिव्ह (FE)', 'Field Executive (FE)'), when: bi('दर आठवड्याला भेट देतात. ट्रे, वाळवणे, गुणवत्ता किंवा संकलनाबद्दल आधी त्यांना फोन करा.', 'Visits every week. Call him first about trays, drying, quality or collection.'), phone: '9876500021', rank: 1 },
  { id: 'fc', roleCode: 'FC', avatar: 'm2', name: bi('राहुल पवार', 'Rahul Pawar'), short: bi('राहुल', 'Rahul'), initials: 'RP', role: bi('फील्ड कोऑर्डिनेटर (FC)', 'Field Coordinator (FC)'), when: bi('प्रकाश यांना जमले नाही तर. पेमेंट, संकलनाची वेळ आणि कच्चा माल.', "When Prakash can't help: payments, collection times and raw material."), phone: '9876500022', rank: 2 },
  { id: 'cm', roleCode: 'CM', avatar: 'm3', name: bi('अनिल देशमुख', 'Anil Deshmukh'), short: bi('अनिल', 'Anil'), initials: 'AD', role: bi('क्लस्टर मॅनेजर (CM)', 'Cluster Manager (CM)'), when: bi('मोठ्या अडचणी: कर्ज, करार किंवा तक्रार सुटत नसेल तर.', "Serious problems: loan, contract, or a complaint that isn't getting solved."), phone: '9876500023', rank: 3 },
]
const NEXT_VISIT = { personId: 'fe', date: '2026-10-26', time: '10:30', slot: bi('सकाळी', 'Morning') }

const LOAN: Loan = {
  principal: 120000, outstanding: 68400, emiAmount: 3250, emisPaid: 14, emisTotal: 36,
  nextEmiDate: '2026-11-05', keepBy: '2026-11-04', status: 'on_track', loanDeskPhone: '9876500030',
  history: [
    { month: '2026-05-01', paidOn: '2026-05-05', status: 'paid', lateFee: 0 },
    { month: '2026-06-01', paidOn: '2026-06-05', status: 'paid', lateFee: 0 },
    { month: '2026-07-01', paidOn: '2026-07-09', status: 'late', lateFee: 50 },
    { month: '2026-08-01', paidOn: '2026-08-05', status: 'paid', lateFee: 0 },
    { month: '2026-09-01', paidOn: '2026-09-05', status: 'paid', lateFee: 0 },
    { month: '2026-10-01', paidOn: '2026-10-05', status: 'paid', lateFee: 0 },
  ],
  subsidy: {
    amount: 42000, percent: 35, current: 2, balanceAfter: 26400,
    stages: [
      { label: bi('अर्ज', 'Applied'), detail: bi('PMFME अर्ज जमा झाला', 'PMFME application submitted'), date: '2025-09-02' },
      { label: bi('तपासणी', 'Checked'), detail: bi('जिल्हा संसाधन व्यक्तीने कागदपत्रे तपासली', 'District resource person checked the papers'), date: '2025-12-18' },
      { label: bi('मंजुरी', 'Approval'), detail: bi('बँक मंजुरीची वाट पाहत आहे. ₹42,000 अनुदान मिळाल्यावर कर्ज ₹26,400 राहील.', 'Waiting for bank approval. After the ₹42,000 subsidy your loan will be ₹26,400.') },
      { label: bi('जमा', 'Released'), detail: bi('अनुदान बँकेत जमा होईल', 'Subsidy is released to the bank') },
      { label: bi('कर्ज कमी', 'Loan cut'), detail: bi('तुमचे कर्ज अनुदानाने कमी होईल', 'Your loan is reduced by the subsidy') },
    ],
  },
}

/* V4: modules of 9:16 short videos (Marathi, Hindi, English), each followed by a quiz. */
const tri = (mr: string, hi: string, en: string): Tri => ({ mr, hi, en })
type VideoDef = { id: string; title: Tri; description: Tri; script: Tri; seconds: number; icon: ModuleInfo['icon'] }
type QuestionDef = QuizQuestion & { right: string; tip: Bi; videoId: string }
type ModuleDef = { id: number; name: Bi; icon: ModuleInfo['icon']; badgeCode?: string; badgeId?: string; videos: VideoDef[]; quiz: QuestionDef[] }
const v = (id: string, icon: ModuleInfo['icon'], seconds: number, title: Tri, description: Tri, script: Tri): VideoDef => ({ id, icon, seconds, title, description, script })
const opts = (...o: [string, string, string, ModuleInfo['icon']?, boolean?][]) => o.map(([id, mr, en, icon, ban]) => ({ id, label: bi(mr, en), icon, ban }))
const MODULE_DEFS: ModuleDef[] = [
  { id: 1, name: bi('ड्रायरची ओळख', 'Know your dryer'), icon: 'r3c8', badgeCode: 'S4S-BDG-0016-2026', badgeId: 'b-dryer',
    videos: [
      v('r-parts', 'r3c8', 32, tri('ड्रायरचे भाग', 'ड्रायर के हिस्से', 'Parts of the dryer'), tri('पॅनेल, ट्रे, पंखा आणि दार — प्रत्येक भागाचे काम.', 'पैनल, ट्रे, पंखा और दरवाज़ा — हर हिस्से का काम.', 'Panel, trays, fan and door: what each part does.'),
        tri('सोलर पॅनेल हवा गरम करते. पंखा ती हवा ट्रेवरून फिरवतो. वाळवताना दार बंद ठेवा.', 'सोलर पैनल हवा गरम करता है. पंखा उस हवा को ट्रे पर घुमाता है. सुखाते समय दरवाज़ा बंद रखें.', 'The solar panel heats the air. The fan moves it over the trays. Keep the door shut while drying.')),
      v('r-sun', 'r2c3', 28, tri('सूर्याची दिशा', 'सूरज की दिशा', 'Facing the sun'), tri('जास्त उष्णतेसाठी पॅनेल दक्षिणेकडे ठेवा.', 'ज़्यादा गर्मी के लिए पैनल दक्षिण की ओर रखें.', 'Turn the panel to the south for the most heat.'),
        tri('सकाळी 9 ते 4 या वेळेत सावली पडणार नाही अशा जागी ड्रायर ठेवा. पॅनेल दक्षिणेकडे ठेवा.', 'सुबह 9 से 4 बजे तक जहाँ छाया न पड़े, वहाँ ड्रायर रखें. पैनल दक्षिण की ओर रखें.', 'Place the dryer where there is no shade from 9 to 4. Face the panel south.')),
      v('r-safe', 'r3c7', 30, tri('सुरक्षित वापर', 'सुरक्षित इस्तेमाल', 'Using it safely'), tri('हात कोरडे, प्लग कोरडा, आणि साफ करण्याआधी स्विच बंद.', 'हाथ सूखे, प्लग सूखा, और सफ़ाई से पहले स्विच बंद.', 'Dry hands, a dry plug, and the switch off before cleaning.'),
        tri('ओल्या हातांनी स्विचला हात लावू नका. पंखा साफ करण्याआधी स्विच बंद करा.', 'गीले हाथों से स्विच न छुएँ. पंखा साफ़ करने से पहले स्विच बंद करें.', 'Never touch the switch with wet hands. Switch off the fan before you clean it.')),
      v('r-care', 'r5c4', 26, tri('रोजची काळजी', 'रोज़ की देखभाल', 'Daily care'), tri('रोज सकाळी पॅनेल पुसा; ट्रे तुटले नाहीत ना ते पाहा.', 'रोज़ सुबह पैनल पोंछें; ट्रे टूटे तो नहीं, देखें.', 'Wipe the panel each morning and check the trays.'),
        tri('पॅनेलवर धूळ म्हणजे कमी उष्णता. रोज सकाळी मऊ ओल्या कापडाने पुसा.', 'पैनल पर धूल मतलब कम गर्मी. रोज़ सुबह मुलायम गीले कपड़े से पोंछें.', 'Dust on the panel means less heat. Wipe it with a soft wet cloth every morning.')),
    ],
    quiz: [
      { id: 'q1-sun', question: bi('पॅनेल कोणत्या दिशेला ठेवावे?', 'Which way should the panel face?'), right: 'a', videoId: 'r-sun', tip: bi('पॅनेल दक्षिणेकडे, सावलीपासून दूर ठेवा.', 'Face the panel south, away from shade.'),
        options: opts(['a', 'दक्षिणेकडे', 'South', 'r3c8'], ['b', 'झाडाखाली', 'Under a tree', 'r5c8'], ['c', 'भिंतीकडे', 'Facing a wall', 'r2c5']) },
      { id: 'q1-safe', question: bi('पंखा साफ करण्याआधी काय कराल?', 'What do you do before cleaning the fan?'), right: 'a', videoId: 'r-safe', tip: bi('साफ करण्याआधी नेहमी स्विच बंद करा.', 'Always switch off before you clean.'),
        options: opts(['a', 'स्विच बंद करा', 'Switch it off'], ['b', 'पंखा चालू ठेवा', 'Keep it running'], ['c', 'त्यावर पाणी ओता', 'Pour water on it']) },
      { id: 'q1-care', question: bi('पॅनेल किती वेळा पुसावे?', 'How often should you wipe the panel?'), right: 'a', videoId: 'r-care', tip: bi('रोज सकाळी पॅनेल पुसा.', 'Wipe the panel every morning.'),
        options: opts(['a', 'रोज सकाळी', 'Every morning'], ['b', 'महिन्यातून एकदा', 'Once a month'], ['c', 'कधीच नाही', 'Never']) },
    ] },
  { id: 2, name: bi('स्वच्छता', 'Hygiene'), icon: 'r5c4', badgeCode: 'S4S-BDG-0021-2026', badgeId: 'b-clean',
    videos: [
      v('r-wash', 'r5c4', 27, tri('हात धुणे', 'हाथ धोना', 'Washing hands'), tri('पिकाला हात लावण्याआधी 20 सेकंद साबणाने हात धुवा.', 'फ़सल छूने से पहले 20 सेकंड साबुन से हाथ धोएँ.', 'Soap and water for 20 seconds before you touch the crop.'),
        tri('साबणाने 20 सेकंद हात धुवा, बोटांच्या मधेही, आणि स्वच्छ कापडाने कोरडे करा.', 'साबुन से 20 सेकंड हाथ धोएँ, उंगलियों के बीच भी, और साफ़ कपड़े से सुखाएँ.', 'Wash with soap for 20 seconds, between the fingers too, and dry on a clean cloth.')),
      v('r-tray', 'r2c9', 30, tri('ट्रे धुणे', 'ट्रे धोना', 'Washing trays'), tri('प्रत्येक बॅचनंतर ट्रे धुऊन उन्हात वाळवा.', 'हर बैच के बाद ट्रे धोकर धूप में सुखाएँ.', 'Wash and sun-dry the trays after every batch.'),
        tri('ट्रेवर राहिलेले जुने तुकडे पुढची बॅच खराब करतात. प्रत्येक ट्रे घासा, धुवा आणि उन्हात वाळवा.', 'ट्रे पर बचे पुराने टुकड़े अगला बैच ख़राब करते हैं. हर ट्रे रगड़ें, धोएँ और धूप में सुखाएँ.', 'Old bits on a tray spoil the next batch. Scrub, rinse and sun-dry every tray.')),
      v('r-water', 'r5c3', 25, tri('स्वच्छ पाणी', 'साफ़ पानी', 'Clean water'), tri('पीक फक्त स्वच्छ, झाकलेल्या पाण्यात धुवा.', 'फ़सल सिर्फ़ साफ़, ढके हुए पानी में धोएँ.', 'Wash the crop only in clean, covered water.'),
        tri('धुण्याचे पाणी झाकलेल्या ड्रममध्ये ठेवा. गढूळ दिसले की बदला.', 'धोने का पानी ढके ड्रम में रखें. गंदा दिखे तो बदलें.', 'Keep washing water in a covered drum. Change it when it looks muddy.')),
      v('r-store', 'r2c7', 29, tri('साठवण', 'भंडारण', 'Storage'), tri('बंद बॅग फळीवर, भिंतीपासून दूर.', 'बंद बोरियाँ पटरे पर, दीवार से दूर.', 'Sealed bags on a pallet, away from the wall.'),
        tri('SFG च्या बॅग घट्ट बंद करा. त्या फळीवर, भिंतीपासून एक वीत दूर ठेवा.', 'SFG की बोरियाँ कसकर बंद करें. उन्हें पटरे पर, दीवार से एक बित्ता दूर रखें.', 'Seal SFG bags tightly. Keep them on a pallet, a hand-span from the wall.')),
    ],
    quiz: [
      { id: 'q2-wash', question: bi('हात किती वेळ धुवावे?', 'How long should you wash your hands?'), right: 'a', videoId: 'r-wash', tip: bi('साबणाने किमान 20 सेकंद हात धुवा.', 'Wash with soap for at least 20 seconds.'),
        options: opts(['a', '20 सेकंद', '20 seconds'], ['b', '2 सेकंद', '2 seconds'], ['c', 'साबणाची गरज नाही', 'No soap needed']) },
      { id: 'q2-store', question: bi('SFG बॅग कुठे ठेवाव्या?', 'Where should SFG bags be kept?'), right: 'a', videoId: 'r-store', tip: bi('बॅग फळीवर, भिंतीपासून दूर ठेवा.', 'Keep bags on a pallet, away from the wall.'),
        options: opts(['a', 'फळीवर', 'On a pallet', 'r2c7'], ['b', 'जमिनीवर', 'On the floor', 'r2c6'], ['c', 'उघड्या बॅगमध्ये', 'In open bags', 'r2c8']) },
      { id: 'q2-water', question: bi('धुण्याचे पाणी कधी बदलाल?', 'When do you change the washing water?'), right: 'a', videoId: 'r-water', tip: bi('पाणी गढूळ दिसले की लगेच बदला.', 'Change it as soon as it looks muddy.'),
        options: opts(['a', 'गढूळ दिसल्यावर', 'When it looks muddy'], ['b', 'आठवड्यातून एकदा', 'Once a week'], ['c', 'कधीच नाही', 'Never']) },
    ] },
  { id: 3, name: bi('ड्रायर वापर', 'Using the dryer'), icon: 'r2c9', badgeCode: 'S4S-BDG-0034-2026', badgeId: 'b-use',
    videos: [
      v('r-start', 'r2c9', 30, tri('ड्रायर सुरू करणे', 'ड्रायर चालू करना', 'Starting the dryer'), tri('पॅनेल स्वच्छ, दार बंद, मग पंखा सुरू — याच क्रमाने.', 'पैनल साफ़, दरवाज़ा बंद, फिर पंखा चालू — इसी क्रम में.', 'Panel clean, door shut, then the fan on, in that order.'),
        tri('पॅनेल पुसा, दार बंद करा, मग पंखा सुरू करा. ट्रे भरण्याआधी 15 मिनिटे थांबा.', 'पैनल पोंछें, दरवाज़ा बंद करें, फिर पंखा चालू करें. ट्रे भरने से पहले 15 मिनट रुकें.', 'Wipe the panel, close the door, then switch on the fan. Wait 15 minutes before loading.')),
      v('r-load', 'r2c9', 28, tri('ट्रे भरण्याची पद्धत', 'ट्रे भरने का तरीका', 'How to load trays'), tri('एकसारखा एक थर — काप एकावर एक नकोत.', 'एक बराबर परत — टुकड़े एक के ऊपर एक नहीं.', 'One even layer: slices must not pile up.'),
        tri('काप एका पातळ थरात पसरा. एकावर एक ठेवलेले काप मधोमध ओलेच राहतात.', 'टुकड़ों को एक पतली परत में फैलाएँ. एक के ऊपर एक रखे टुकड़े बीच में गीले रह जाते हैं.', 'Spread the slices in one thin layer. Piled slices stay wet in the middle.')),
      v('r-slice', 'r1c7', 28, tri('कांदा किती जाड कापावा?', 'प्याज़ कितना मोटा काटें?', 'How thick to slice onion'), tri('3 मिमी काप एकसारखे वाळतात आणि रंग टिकतो.', '3 मिमी के टुकड़े बराबर सूखते हैं और रंग बना रहता है.', '3 mm slices dry evenly and keep their colour.'),
        tri('कांदा 3 मिलीमीटर जाड कापा. जाड काप नीट वाळत नाहीत आणि ओलावा राहतो.', 'प्याज़ 3 मिलीमीटर मोटा काटें. मोटे टुकड़े ठीक से नहीं सूखते और नमी रह जाती है.', 'Slice onion 3 millimetres thick. Thick slices do not dry well and keep moisture.')),
      v('r-crisp', 'r3c8', 30, tri('SFG तयार आहे का? कुरकुरीत चाचणी', 'SFG तैयार है? कुरकुरा टेस्ट', 'Is the SFG ready? The crisp test'), tri('काप वाकवा: तुटला तर तयार.', 'टुकड़ा मोड़ें: टूट जाए तो तैयार.', 'Bend a slice: if it snaps, it is ready.'),
        tri('एक काप हातात घ्या आणि वाकवा. तो तुटला तर SFG तयार आहे. वाकला तर अजून वाळवा.', 'एक टुकड़ा हाथ में लें और मोड़ें. वह टूट जाए तो SFG तैयार है. मुड़ जाए तो और सुखाएँ.', 'Take one slice and bend it. If it snaps, the SFG is ready. If it bends, dry it more.')),
      v('r-clean', 'r2c7', 30, tri('परिसर स्वच्छ, कीटक दूर', 'साफ़ जगह, कीड़े दूर', 'Clean premises keep insects away'), tri('झाकलेले ट्रे आणि झाडलेली जमीन कीटक रोखतात.', 'ढके ट्रे और साफ़ फ़र्श कीड़ों को रोकते हैं.', 'Covered trays and a swept floor stop insects.'),
        tri('ड्रायरजवळ कचरा ठेवू नका. ट्रे झाकून ठेवा. रोज जागा झाडा.', 'ड्रायर के पास कचरा न रखें. ट्रे ढककर रखें. रोज़ जगह झाड़ें.', 'Keep waste away from the dryer. Keep trays covered. Sweep the area every day.')),
    ],
    quiz: [
      { id: 'q3-slice', question: bi('कोणता काप बरोबर आहे?', 'Which slice is right?'), right: 'a', videoId: 'r-slice', tip: bi('कांदा 3 मिमी पातळ कापा; जाड कापात ओलावा राहतो.', 'Slice onion 3 mm thin; thick slices keep moisture.'),
        options: opts(['a', 'पातळ काप', 'Thin slices', 'r1c7'], ['b', 'जाड काप', 'Thick slices', 'r2c9'], ['c', 'पूर्ण कांदा', 'Whole onion', 'r1c7', true]) },
      { id: 'q3-load', question: bi('ट्रेवर काप कसे ठेवावे?', 'How should slices sit on a tray?'), right: 'b', videoId: 'r-load', tip: bi('काप एका पातळ थरात पसरा, एकावर एक नको.', 'Spread slices in one thin layer, never piled.'),
        options: opts(['a', 'ढीग करून', 'Piled up'], ['b', 'एका पातळ थरात', 'In one thin layer'], ['c', 'सालीसह मिसळून', 'Mixed with peel']) },
      { id: 'q3-crisp', question: bi('SFG कधी तयार असते?', 'When is the SFG ready?'), right: 'b', videoId: 'r-crisp', tip: bi('काप वाकवून पाहा: तुटला तरच तयार.', 'Bend a slice: it is ready only when it snaps.'),
        options: opts(['a', 'मऊ असताना', 'When soft', 'r5c3'], ['b', 'कुरकुरीत', 'When crisp', 'r3c8'], ['c', 'ओलसर', 'When moist', 'r5c4', true]) },
      { id: 'q3-clean', question: bi('कीटक टाळण्यासाठी काय कराल?', 'What keeps insects away?'), right: 'c', videoId: 'r-clean', tip: bi('ट्रे झाकून ठेवा आणि रोज जागा झाडा.', 'Keep trays covered and sweep every day.'),
        options: opts(['a', 'कचरा जवळ', 'Waste nearby', 'r5c1', true], ['b', 'ट्रे उघडे', 'Trays open', 'r2c9', true], ['c', 'झाकलेले ट्रे', 'Covered trays', 'r2c7']) },
    ] },
  { id: 4, name: bi('गुणवत्ता श्रेणी', 'Quality grades'), icon: 'r3c3',
    videos: [
      v('r-grade', 'r3c3', 34, tri('A, B, C श्रेणी', 'A, B, C ग्रेड', 'Grades A, B, C'), tri('ओलावा, रंग आणि आकार मिळून श्रेणी ठरते.', 'नमी, रंग और आकार मिलकर ग्रेड तय करते हैं.', 'Moisture, colour and size decide your grade.'),
        tri('A श्रेणीला सर्वात जास्त पैसे मिळतात. नीट वाळवा, रंग फिकट आणि आकार एकसारखा ठेवा.', 'A ग्रेड को सबसे ज़्यादा पैसे मिलते हैं. अच्छे से सुखाएँ, रंग हल्का और आकार बराबर रखें.', 'Grade A pays the most. Dry well, keep the colour light and the size even.')),
      v('r-moist', 'r5c4', 27, tri('ओलावा', 'नमी', 'Moisture'), tri('ओलसर बॅगमुळे श्रेणी आणि पैसे दोन्ही कमी.', 'नम बोरियों से ग्रेड और पैसे दोनों कम.', 'Moist bags lose grade and money.'),
        tri('फक्त कुरकुरीत SFG भरा. एक ओलसर काप पूर्ण बॅग खराब करू शकतो.', 'सिर्फ़ कुरकुरा SFG भरें. एक नम टुकड़ा पूरी बोरी ख़राब कर सकता है.', 'Pack only crisp SFG. One moist slice can spoil a whole bag.')),
      v('r-colour', 'r1c7', 26, tri('रंग', 'रंग', 'Colour'), tri('जास्त उष्णतेने काप तपकिरी होतात.', 'ज़्यादा गर्मी से टुकड़े भूरे हो जाते हैं.', 'Too much heat turns slices brown.'),
        tri('काप वाळल्यानंतर ट्रे आत ठेवू नका. तपकिरी कापांना कमी श्रेणी मिळते.', 'टुकड़े सूखने के बाद ट्रे अंदर न रखें. भूरे टुकड़ों को कम ग्रेड मिलता है.', 'Take the trays out once the slices are dry. Brown slices get a lower grade.')),
    ],
    quiz: [
      { id: 'q4-grade', question: bi('श्रेणी कशावरून ठरते?', 'What decides the grade?'), right: 'a', videoId: 'r-grade', tip: bi('ओलावा, रंग आणि आकार तिन्ही पाहिले जातात.', 'Moisture, colour and size are all checked.'),
        options: opts(['a', 'ओलावा, रंग, आकार', 'Moisture, colour, size'], ['b', 'फक्त वजन', 'Only the weight'], ['c', 'फक्त रंग', 'Only the colour']) },
      { id: 'q4-moist', question: bi('ओलसर बॅगचे काय होते?', 'What happens to a moist bag?'), right: 'a', videoId: 'r-moist', tip: bi('फक्त कुरकुरीत SFG भरा.', 'Pack only crisp SFG.'),
        options: opts(['a', 'श्रेणी कमी होते', 'It loses grade'], ['b', 'जास्त पैसे मिळतात', 'It earns more'], ['c', 'काहीच नाही', 'Nothing']) },
      { id: 'q4-colour', question: bi('काप तपकिरी का होतात?', 'Why do slices turn brown?'), right: 'a', videoId: 'r-colour', tip: bi('काप वाळले की ट्रे बाहेर काढा.', 'Take trays out once the slices are dry.'),
        options: opts(['a', 'जास्त उष्णता', 'Too much heat'], ['b', 'पातळ काप', 'Thin slices'], ['c', 'स्वच्छ ट्रे', 'Clean trays']) },
    ] },
  { id: 5, name: bi('पॅकिंग व रवानगी', 'Packing & dispatch'), icon: 'r2c7',
    videos: [
      v('r-pack', 'r2c7', 29, tri('बॅग भरणे', 'बोरी भरना', 'Filling bags'), tri('रेषेपर्यंत भरा आणि घट्ट बंद करा.', 'निशान तक भरें और कसकर बंद करें.', 'Fill to the line and seal tight.'),
        tri('प्रत्येक बॅग छापलेल्या रेषेपर्यंत भरा, हवा काढा आणि बंद करा.', 'हर बोरी छपी हुई लाइन तक भरें, हवा निकालें और बंद करें.', 'Fill each bag up to the printed line, press out the air and seal it.')),
      v('r-label', 'r2c8', 25, tri('लेबल', 'लेबल', 'Labels'), tri('प्रत्येक बॅगवर तुमचा कोड, पीक आणि तारीख.', 'हर बोरी पर आपका कोड, फ़सल और तारीख़.', 'Your code, the crop and the date on every bag.'),
        tri('लेबलवर तुमचा ME कोड, पीक आणि तारीख लिहा, म्हणजे बॅग तुमची आहे हे कळेल.', 'लेबल पर अपना ME कोड, फ़सल और तारीख़ लिखें, ताकि पता चले बोरी आपकी है.', 'Write your ME code, the crop and the date on the label, so the bag is known to be yours.')),
    ],
    quiz: [
      { id: 'q5-pack', question: bi('बॅग किती भरावी?', 'How full should a bag be?'), right: 'a', videoId: 'r-pack', tip: bi('छापलेल्या रेषेपर्यंतच भरा.', 'Fill only up to the printed line.'),
        options: opts(['a', 'रेषेपर्यंत', 'Up to the line'], ['b', 'अर्धी', 'Half full'], ['c', 'ओसंडून', 'Overflowing']) },
      { id: 'q5-label', question: bi('लेबलवर काय लिहाल?', 'What goes on the label?'), right: 'a', videoId: 'r-label', tip: bi('ME कोड, पीक आणि तारीख तिन्ही लिहा.', 'Write the ME code, crop and date.'),
        options: opts(['a', 'कोड, पीक, तारीख', 'Code, crop, date'], ['b', 'फक्त नाव', 'Only your name'], ['c', 'काहीच नाही', 'Nothing']) },
    ] },
  { id: 6, name: bi('पैसे व हप्ते', 'Money & EMIs'), icon: 'r2c1',
    videos: [
      v('r-emi', 'r2c1', 31, tri('हप्ता कसा कापला जातो', 'किस्त कैसे कटती है', 'How the EMI is deducted'), tri('5 तारखेला ऑटो-डेबिट — 4 तारखेपर्यंत पैसे ठेवा.', '5 तारीख़ को ऑटो-डेबिट — 4 तारीख़ तक पैसे रखें.', 'Auto-debit on the 5th: keep the money in by the 4th.'),
        tri('बँक 5 तारखेला हप्ता घेते. खात्यात पैसे नसतील तर विलंब शुल्क लागते.', 'बैंक 5 तारीख़ को किस्त लेता है. खाते में पैसे न हों तो लेट फ़ीस लगती है.', 'The bank takes the EMI on the 5th. If the money is not there, a late fee is added.')),
      v('r-save', 'r2c10', 27, tri('बचत', 'बचत', 'Saving'), tri('प्रत्येक पेमेंटनंतर थोडी बचत बाजूला ठेवा.', 'हर भुगतान के बाद थोड़ी बचत अलग रखें.', 'Put a little aside after every payment.'),
        tri('मंद महिन्यासाठी एका हप्त्याएवढे पैसे खात्यात राखून ठेवा.', 'धीमे महीने के लिए एक किस्त जितने पैसे खाते में बचाकर रखें.', "Keep one EMI's worth in your account for a slow month.")),
    ],
    quiz: [
      { id: 'q6-emi', question: bi('हप्ता कधी कापला जातो?', 'When is the EMI taken?'), right: 'a', videoId: 'r-emi', tip: bi('5 तारखेला; 4 तारखेपर्यंत पैसे ठेवा.', 'On the 5th: keep the money in by the 4th.'),
        options: opts(['a', '5 तारखेला', 'On the 5th'], ['b', '20 तारखेला', 'On the 20th'], ['c', 'कधीही', 'Any day']) },
      { id: 'q6-late', question: bi('खात्यात पैसे नसतील तर?', 'What if the money is not in the account?'), right: 'a', videoId: 'r-emi', tip: bi('पैसे नसल्यास विलंब शुल्क लागते.', 'A late fee is added when the money is not there.'),
        options: opts(['a', 'विलंब शुल्क', 'A late fee'], ['b', 'काहीच नाही', 'Nothing'], ['c', 'कर्ज बंद होते', 'The loan closes']) },
    ] },
  { id: 7, name: bi('व्यवसाय वाढवा', 'Grow your business'), icon: 'r5c8',
    videos: [
      v('r-grow', 'r1c6', 33, tri('दुसरे पीक', 'दूसरी फ़सल', 'A second crop'), tri('आले आणि लसूण वर्षभर ड्रायरला काम देतात.', 'अदरक और लहसुन साल भर ड्रायर को काम देते हैं.', 'Ginger and garlic keep the dryer busy all year.'),
        tri('कांद्याचा हंगाम संपला की आले किंवा लसूण वाळवा. S4S कोणते पीक घेत आहे ते FE ला विचारा.', 'प्याज़ का मौसम ख़त्म होने पर अदरक या लहसुन सुखाएँ. S4S कौन सी फ़सल ले रहा है, FE से पूछें.', 'When the onion season ends, dry ginger or garlic. Ask your FE which crop S4S is buying.')),
    ],
    quiz: [
      { id: 'q7-crop', question: bi('ड्रायरला वर्षभर काम कसे मिळेल?', 'What keeps the dryer busy all year?'), right: 'a', videoId: 'r-grow', tip: bi('हंगामानुसार दुसरे पीक वाळवा.', 'Dry a second crop when the season changes.'),
        options: opts(['a', 'दुसरे पीक', 'A second crop', 'r1c6'], ['b', 'हंगाम संपला की बंद', 'Stop off-season', 'r2c9'], ['c', 'फक्त कांदा', 'Only onion', 'r1c7']) },
      { id: 'q7-ask', question: bi('S4S कोणते पीक घेते ते कोण सांगेल?', 'Who tells you which crop S4S is buying?'), right: 'a', videoId: 'r-grow', tip: bi('तुमच्या FE ला विचारा.', 'Ask your FE.'),
        options: opts(['a', 'तुमचे FE', 'Your FE'], ['b', 'कोणीही नाही', 'Nobody'], ['c', 'व्यापारी', 'A trader']) },
    ] },
]
const PASS_PCT = 60
const QUIZ_XP = 20
const ALL_VIDEOS = MODULE_DEFS.flatMap((m) => m.videos.map((x) => ({ ...x, moduleId: m.id })))
const ALWAYS_DONE = new Set(MODULE_DEFS.slice(0, 2).flatMap((m) => m.videos.map((x) => x.id)))
const videoDone = (id: string) => ALWAYS_DONE.has(id) || S.doneVideos.includes(id)
const passed = (m: ModuleDef) => (S.quizBest[m.id] ?? 0) / m.quiz.length * 100 >= PASS_PCT
const biOf = (x: Tri): Bi => bi(x.mr, x.en)
const LEVEL_NAME = bi('प्रक्रिया प्रवीण', 'Processing Pro')
/** V3 (LN-1). Earned ones carry `earnedOn`; the rest show progress. */
const badges = (modulesDone: number, quizRight: number): Badge[] => [
  { id: 'b-first', name: bi('पहिली रील', 'First reel'), how: bi('पहिली रील पाहून प्रश्नाचे बरोबर उत्तर द्या.', 'Watch your first reel and answer it right.'), icon: 'r3c8', earnedOn: '2025-09-05' },
  { id: 'b-dryer', name: bi('ड्रायर जाणकार', 'Dryer expert'), how: bi('"ड्रायरची ओळख" मॉड्यूल पूर्ण करा.', 'Finish the "Know your dryer" module.'), icon: 'r2c9', earnedOn: '2025-10-11' },
  { id: 'b-clean', name: bi('स्वच्छता रक्षक', 'Hygiene hero'), how: bi('"स्वच्छता" मॉड्यूल पूर्ण करा.', 'Finish the "Hygiene" module.'), icon: 'r5c4', earnedOn: '2026-01-20' },
  { id: 'b-gradeA', name: bi('A श्रेणी महिना', 'Grade A month'), how: bi('एका महिन्यात A श्रेणी मिळवा.', 'Get grade A for a whole month.'), icon: 'r3c3', earnedOn: '2026-08-31' },
  { id: 'b-use', name: bi('वाळवण प्रवीण', 'Drying pro'), how: bi('"ड्रायर वापर" मॉड्यूल आणि त्याची प्रश्नमंजूषा पूर्ण करा.', 'Finish "Using the dryer" and its quiz.'), icon: 'r2c9', ...(passed(MODULE_DEFS[2]) && MODULE_DEFS[2].videos.every((x) => videoDone(x.id)) ? { earnedOn: TODAY } : { progress: { done: MODULE_DEFS[2].videos.filter((x) => videoDone(x.id)).length, total: MODULE_DEFS[2].videos.length + 1 } }) },
  { id: 'b-shed', name: bi('नीटनेटकी जागा', 'Tidy work place'), how: bi('जागा तपासणीत "चांगले" मिळवा.', 'Get "Good" in the work-place audit.'), icon: 'r2c5', earnedOn: '2026-10-09' },
  { id: 'b-streak', name: bi('7 दिवस सलग', '7-day streak'), how: bi('सलग 7 दिवस रील पाहा.', 'Watch a reel 7 days in a row.'), icon: 'r5c8', progress: { done: 6, total: 7 } },
  { id: 'b-quiz', name: bi('प्रश्नमंजूषा वीर', 'Quiz star'), how: bi('10 प्रश्नांची बरोबर उत्तरे द्या.', 'Answer 10 questions right.'), icon: 'r4c5', progress: { done: Math.min(10, quizRight), total: 10 } },
  { id: 'b-all', name: bi('सर्व मॉड्यूल', 'All modules'), how: bi('सर्व 7 मॉड्यूल पूर्ण करा.', 'Finish all 7 modules.'), icon: 'r3c10', progress: { done: modulesDone, total: 7 } },
]
function learnState(): LearnState {
  let open = true
  const modules: ModuleInfo[] = MODULE_DEFS.map((m) => {
    const videos = m.videos.map((x) => ({ id: x.id, title: biOf(x.title), done: videoDone(x.id) }))
    const done = videos.filter((x) => x.done).length
    const complete = done === videos.length && passed(m)
    const status: ModuleInfo['status'] = complete ? 'done' : open ? 'now' : 'lock'
    if (!complete) open = false
    return { id: m.id, name: m.name, icon: m.icon, total: videos.length, done, status, badge: complete ? m.badgeCode : undefined, videos,
      quiz: { total: m.quiz.length, passed: passed(m), best: S.quizBest[m.id] } }
  })
  const now = modules.find((m) => m.status === 'now')
  const nextVideo = now ? now.videos.find((x) => !x.done) ?? now.videos[0] : null
  const modulesDone = modules.filter((m) => m.status === 'done').length
  return {
    xp: S.xp, levelMax: 1000, level: S.xp >= 1000 ? 5 : 4, levelName: LEVEL_NAME, streak: 6, rank: 3, village: bi('पाचोड', 'Pachod'),
    dailyGoal: 2, todayDone: S.todayDone, goalClaimed: S.goalClaimed, modules,
    next: now && nextVideo ? { moduleId: now.id, videoId: nextVideo.id, title: nextVideo.title } : null,
    badges: badges(modulesDone, 5 + Object.values(S.quizBest).reduce((a, x) => a + x, 0) - 6).sort((a, b) => Number(!!b.earnedOn) - Number(!!a.earnedOn)), reelXp: REEL_XP,
  }
}

/* ------------------------------------------------------------------ V3: home cards */
const WEATHER: Weather = {
  place: bi('पैठण', 'Paithan'), alertAtPct: 60,
  days: [
    { date: '2026-10-23', icon: 'sun', maxC: 32, minC: 21, rainPct: 10 },
    { date: '2026-10-24', icon: 'partly', maxC: 33, minC: 22, rainPct: 5 },
    { date: '2026-10-25', icon: 'rain', maxC: 27, minC: 21, rainPct: 65 },
    { date: '2026-10-26', icon: 'cloud', maxC: 29, minC: 21, rainPct: 30 },
    { date: '2026-10-27', icon: 'storm', maxC: 26, minC: 20, rainPct: 75 },
    { date: '2026-10-28', icon: 'partly', maxC: 30, minC: 20, rainPct: 20 },
    { date: '2026-10-29', icon: 'sun', maxC: 31, minC: 20, rainPct: 5 },
  ],
}
/** Bags per crop in October's SFG slots; ginger's 21 Oct slot was turned back for insects. */
function dryBags(): DryBags {
  const pm = processingMonth(OCT)
  const crops: CropFlow[] = pm.mtd.map((c) => {
    const bags = SLOTS[OCT].reduce((a, sl) => a + (sl.crops.find((x) => x.crop === c.crop)?.bags ?? 0), 0)
    const rejected = c.crop === 'ginger' ? 1 : 0
    return {
      crop: c.crop, rawInKg: c.rmInKg, processedKg: c.rmProcessedKg, sfgKg: c.sfgDispatchKg, bags,
      wasteKg: r1(c.rmInKg - c.rmProcessedKg), wastePct: c.wastagePct, trips: SLOTS[OCT].length, cleanTrips: SLOTS[OCT].length - rejected, insectRejections: rejected,
    }
  })
  return { from: pm.from, to: pm.to, crops }
}
function topThree(): TopThree {
  const oct = qualityMonth(OCT)
  const all = oct.mtd.reduce((a, r) => a + r.a + r.b + r.c, 0)
  const aBags = Math.round((oct.mtd.reduce((a, r) => a + r.a, 0) / all) * 100)
  const pm = processingMonth(OCT)
  const total = pm.days.length
  const row = (id: string, mr: string, en: string, initials: string, q: number, g: Grade, a: number, d: number): BoardRow => ({ id, name: bi(mr, en), initials, qualityScore: q, grade: g, aBagsPct: a, daysWorked: d, daysTotal: total })
  return {
    cluster: bi('पैठण क्लस्टर', 'Paithan cluster'), month: MONTHS[OCT], targetDaysPct: 80, gradeATargetPct: 60,
    top: [row('d1', 'सुनीता ताई', 'Sunita Tai', 'ST', 92.4, 'A', 78, 21), row('d2', 'कविता ताई', 'Kavita Tai', 'KT', 89.1, 'A', 71, 20), row('d3', 'मीना ताई', 'Meena Tai', 'MT', 86.0, 'A', 66, 19)],
    me: { ...row('me', 'रोहिणी ताई', 'Rohini Tai', 'RK', QS[OCT], GRADE[OCT], aBags, pm.daysProcessed), rank: 5, rankOf: 24 },
  }
}
const SHED_FE = { name: PEOPLE[0].name, phone: PEOPLE[0].phone }
const shedStock = (): ShedStock => ({
  asOf: `${TODAY}T08:15:00+05:30`,
  raw: [
    { crop: 'onion', kg: 12, capacityKg: 200, dailyUseKg: 38, thresholdKg: 40 },
    { crop: 'ginger', kg: 30, capacityKg: 120, dailyUseKg: 24, thresholdKg: 25 },
  ],
  sfg: { kg: 7.4, bags: 5, nextPickup: '2026-10-24' },
  fe: SHED_FE, pendingRequest: S.rmRequest, presetsKg: [40, 80, 120, 160], crateKg: 20,
})

/* ------------------------------------------------------------------ V3: machines and the work-place audit */
const SCENE: Record<string, (k: number) => string> = {
  field: (k) => `<rect y="120" width="320" height="120" fill="#C9B79A"/><rect y="120" width="320" height="14" fill="#B8A584"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${20 + i * 60 + k * 6}" y="150" width="40" height="70" rx="4" fill="#A89070" opacity=".5"/>`).join('')}`,
  fbd: () => `<rect y="150" width="320" height="90" fill="#BFB29A"/><rect x="70" y="80" width="180" height="90" rx="6" fill="#C8463C"/><rect x="82" y="92" width="156" height="30" fill="#E07A6E"/><rect x="80" y="170" width="10" height="40" fill="#7A2A24"/><rect x="230" y="170" width="10" height="40" fill="#7A2A24"/>`,
  scd: (k) => `<rect y="150" width="320" height="90" fill="#BFB29A"/><polygon points="${50 + k * 10},170 270,110 280,140 60,200" fill="#7FA9C9" stroke="#3E6E92" stroke-width="4"/><line x1="70" y1="196" x2="70" y2="230" stroke="#555" stroke-width="6"/><line x1="268" y1="140" x2="268" y2="230" stroke="#555" stroke-width="6"/>`,
  cutter: () => `<rect y="150" width="320" height="90" fill="#BFB29A"/><rect x="100" y="70" width="120" height="120" rx="8" fill="#ECECEA" stroke="#9A9A98" stroke-width="3"/><rect x="118" y="92" width="84" height="40" rx="4" fill="#D8D8D4"/><circle cx="160" cy="160" r="14" fill="#6C696D"/>`,
  storage: (k) => `<rect y="150" width="320" height="90" fill="#BFB29A"/>${[0, 1, 2, 3].map((i) => `<ellipse cx="${70 + i * 60 + k * 4}" cy="170" rx="26" ry="34" fill="#D9C7A0" stroke="#A88E5E" stroke-width="3"/>`).join('')}`,
  drying: () => `<rect y="150" width="320" height="90" fill="#BFB29A"/>${[0, 1, 2].map((i) => `<rect x="40" y="${80 + i * 34}" width="240" height="20" rx="3" fill="#E9D8B4" stroke="#9C8458" stroke-width="3"/>`).join('')}`,
  table: () => `<rect y="150" width="320" height="90" fill="#BFB29A"/><rect x="60" y="110" width="200" height="16" rx="3" fill="#8E6F4E"/><rect x="74" y="126" width="10" height="70" fill="#6E5236"/><rect x="236" y="126" width="10" height="70" fill="#6E5236"/><circle cx="130" cy="102" r="12" fill="#C98FB0"/><circle cx="160" cy="100" r="12" fill="#C98FB0"/>`,
  bags: (k) => `<rect y="150" width="320" height="90" fill="#BFB29A"/><rect x="40" y="186" width="240" height="14" fill="#8E6F4E"/>${[0, 1, 2].map((i) => `<rect x="${60 + i * 70 + k * 3}" y="110" width="56" height="76" rx="10" fill="#F2EBDD" stroke="#A89A80" stroke-width="3"/>`).join('')}`,
}
/** A drawn stand-in for a site photo (data URL); a real backend sends photo URLs. */
const photo = (scene: string, k: number, caption: Bi): AuditPhoto => ({
  caption,
  url: 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE3F0"/><stop offset="1" stop-color="#EEF4F6"/></linearGradient></defs><rect width="320" height="240" fill="url(#s)"/>${SCENE[scene](k)}</svg>`),
})
const ph = (scene: string, n: number, mr: string, en: string) => Array.from({ length: n }, (_, k) => photo(scene, k, bi(`${mr} ${k + 1}`, `${en} ${k + 1}`)))
/** V4: one audit a month. Ratings per section, newest first: work, FBD, SCD, cutter, hygiene, RM, drying, cutting, SFG. */
const AUDIT_PLAN: { month: string; on: string; by: 'fe' | 'fc'; r: string }[] = [
  { month: '2026-10-01', on: '2026-10-09', by: 'fe', r: 'gggfggggf' },
  { month: '2026-09-01', on: '2026-09-11', by: 'fe', r: 'ggfffgfgg' },
  { month: '2026-08-01', on: '2026-08-08', by: 'fe', r: 'gfgfggfff' },
  { month: '2026-07-01', on: '2026-07-10', by: 'fc', r: 'ffgpfgfpf' },
  { month: '2026-06-01', on: '2026-06-09', by: 'fe', r: 'gggggggfg' },
  { month: '2026-05-01', on: '2026-05-12', by: 'fe', r: 'gggfgfggg' },
]
const RATE: Record<string, AuditRating> = { g: 'good', f: 'fair', p: 'poor' }
/** What the auditor writes when a section is fair or poor. */
const FIX: Record<string, { fair: Bi; poor: Bi }> = {
  work: { fair: bi('पावसाचे पाणी साचते. छोटा चर ठेवा.', 'Rain water collects. Keep a small drain.'), poor: bi('जागा ओलसर आणि सावलीत आहे. ड्रायर उन्हात हलवा.', 'The area is damp and in shade. Move the dryer into the sun.') },
  fbd: { fair: bi('पंख्याची जाळी धुळीने भरली आहे. दर आठवड्याला स्वच्छ करा.', 'The fan mesh is dusty. Clean it every week.'), poor: bi('पंखा आवाज करतो. देखभाल समस्या नोंदवा.', 'The fan is noisy. Raise a maintenance issue.') },
  scd: { fair: bi('पॅनेलवर धूळ आहे. रोज सकाळी पुसा.', 'The panels are dusty. Wipe them every morning.'), poor: bi('एका पॅनेलला तडा आहे. FE ला कळवा.', 'One panel is cracked. Tell your FE.') },
  cutter: { fair: bi('पात्याला धार लावा; गरज असल्यास देखभाल समस्या नोंदवा.', 'Get the blade sharpened; raise a maintenance issue if needed.'), poor: bi('पाते बोथट आणि बेल्ट सैल. देखभाल समस्या नोंदवा.', 'Blade blunt and belt loose. Raise a maintenance issue.') },
  hygiene: { fair: bi('कचऱ्याचा डबा उघडा होता. झाकून 10 मीटर दूर ठेवा.', 'The waste bin was open. Cover it and keep it 10 m away.'), poor: bi('जवळ साचलेले पाणी आणि जनावरे. जागा स्वच्छ करा.', 'Stagnant water and animals nearby. Clean up the area.') },
  rm: { fair: bi('कच्चा माल जमिनीवर होता. पोत्यावर किंवा फळीवर ठेवा.', 'Raw material was on the floor. Keep it on sacks or a pallet.'), poor: bi('कच्चा माल उन्हात सडत होता. सावलीत, हवेशीर जागी ठेवा.', 'Raw material was rotting in the sun. Keep it in an airy, shaded spot.') },
  drying: { fair: bi('ट्रे एकावर एक ठेवले होते. एका थरात पसरा.', 'Trays were stacked. Spread them in one layer.'), poor: bi('वाळवण जागेत धूळ आणि कीटक. ट्रे झाका.', 'Dust and insects in the drying area. Cover the trays.') },
  cutting: { fair: bi('वापर नसताना कापणीचे टेबल झाकून ठेवा.', 'Cover the cutting table when it is not in use.'), poor: bi('टेबलवर जुने काप राहिले होते. रोज धुवा.', 'Old slices were left on the table. Wash it every day.') },
  sfg: { fair: bi('बॅग जमिनीवर न ठेवता फळीवर ठेवा.', 'Keep the bags on a pallet, off the floor.'), poor: bi('बॅग उघड्या होत्या. घट्ट बंद करा.', 'Bags were left open. Seal them tightly.') },
}
const auditFor = (i: number): WorkPlaceAudit => {
  const plan = AUDIT_PLAN[i]
  const rating = (k: number) => RATE[plan.r[k]]
  const sec = <T extends AuditSection>(base: T, k: number): T => {
    const rt = rating(k)
    return rt === 'good' ? { ...base, rating: rt, suggestion: i === 0 ? base.suggestion : undefined } : { ...base, rating: rt, note: undefined, suggestion: FIX[base.key][rt] }
  }
  const all = [...plan.r].map((c) => RATE[c])
  const overall: AuditRating = all.includes('poor') ? 'poor' : all.filter((x) => x === 'fair').length >= 3 ? 'fair' : 'good'
  const who = plan.by === 'fe' ? PEOPLE[0] : PEOPLE[1]
  return {
    month: plan.month, groupLeader: bi('रोहिणी काळे', 'Rohini Kale'), auditor: { name: who.name, role: who.role },
    geography: bi('पाचोड · पैठण (छ. संभाजीनगर)', 'Pachod · Paithan (Chh. Sambhajinagar)'), inspectedOn: plan.on, gps: { lat: 19.60112, lng: 75.41024 }, overall,
    workArea: sec({ key: 'work', title: bi('कामाची जागा', 'Work area'), areaType: bi('शेत', 'Farm'), rating: 'good' as AuditRating, photos: ph('field', 3, 'तपासणी फोटो', 'Inspection photo'),
      note: bi('जागा सपाट, कोरडी आणि उन्हात आहे.', 'The area is level, dry and in the sun.'), suggestion: bi('पावसाळ्यात पाणी वाहून जाण्यासाठी छोटा चर ठेवा.', 'Keep a small drain so rain water runs off.') }, 0),
    machinery: [
      sec({ key: 'fbd', machine: 'fbd' as const, title: bi('FBD', 'FBD'), rating: 'good' as AuditRating, activeUnits: 2, photos: ph('fbd', 2, 'FBD', 'FBD'), note: bi('चालू स्थितीत', 'Healthy'), suggestion: bi('पंख्याची जाळी दर आठवड्याला स्वच्छ करा.', 'Clean the fan mesh every week.') }, 1),
      sec({ key: 'scd', machine: 'scd' as const, title: bi('SCD', 'SCD'), rating: 'good' as AuditRating, activeUnits: 4, photos: ph('scd', 2, 'SCD', 'SCD'), note: bi('चालू स्थितीत', 'Healthy'), suggestion: bi('पॅनेल रोज सकाळी पुसा.', 'Wipe the panels every morning.') }, 2),
      sec({ key: 'cutter', machine: 'cutter' as const, title: bi('कटर मशीन', 'Cutter machine'), rating: 'good' as AuditRating, activeUnits: 1, photos: ph('cutter', 2, 'कटर', 'Cutter'), note: bi('पाते बोथट होत आहे', 'Blade is getting blunt'), suggestion: bi('पात्याला धार लावा; गरज असल्यास देखभाल समस्या नोंदवा.', 'Get the blade sharpened; raise a maintenance issue if needed.') }, 3),
    ],
    hygiene: sec({ key: 'hygiene', title: bi('स्वच्छता आणि दूषित होण्याचा धोका', 'Hygiene and cross-contamination'), rating: 'good' as AuditRating, photos: [],
      note: bi('जवळ जनावरे, साचलेले पाणी, कचरा किंवा अन्नसुरक्षेचा धोका आढळला नाही.', 'No animals, stagnant water, waste or food-safety hazards near the unit.'), suggestion: bi('कचऱ्याचा डबा झाकून 10 मीटर दूर ठेवा.', 'Keep the waste bin covered and 10 m away.') }, 4),
    zones: [
      sec({ key: 'rm', title: bi('कच्चा माल (RM) साठवण', 'Raw material (RM) storage'), rating: 'good' as AuditRating, photos: ph('storage', 2, 'RM साठवण', 'RM storage') }, 5),
      sec({ key: 'drying', title: bi('सोलर / मशीन वाळवण जागा', 'Solar / machine drying area'), rating: 'good' as AuditRating, photos: ph('drying', 2, 'वाळवण', 'Drying') }, 6),
      sec({ key: 'cutting', title: bi('कापणी आणि चिरणी जागा', 'Cutting and slicing station'), rating: 'good' as AuditRating, photos: ph('table', 2, 'कापणी', 'Cutting') }, 7),
      sec({ key: 'sfg', title: bi('SFG साठवण', 'SFG storage'), rating: 'good' as AuditRating, photos: ph('bags', 2, 'SFG साठवण', 'SFG storage'), suggestion: bi('बॅग जमिनीवर न ठेवता फळीवर ठेवा.', 'Keep the bags on a pallet, off the floor.') }, 8),
    ],
  }
}
const AUDITS = AUDIT_PLAN.map((_, i) => auditFor(i))
const auditSummary = (a: WorkPlaceAudit): AuditSummary => {
  const secs = [a.workArea, ...a.machinery, a.hygiene, ...a.zones]
  const counts = { good: 0, fair: 0, poor: 0 } as Record<AuditRating, number>
  secs.forEach((x) => { counts[x.rating] += 1 })
  return { month: a.month, inspectedOn: a.inspectedOn, overall: a.overall, auditor: a.auditor.name, counts, suggestions: secs.filter((x) => x.suggestion).length }
}
const ASSETS: Assets = {
  machines: [
    { code: 'FBD-PAC2-0141', type: 'fbd', status: 'working', installedOn: '2025-08-14' },
    { code: 'FBD-PAC2-0142', type: 'fbd', status: 'working', installedOn: '2025-08-14' },
    { code: 'SCD-PAC2-0308', type: 'scd', status: 'working', installedOn: '2025-08-14' },
    { code: 'SCD-PAC2-0309', type: 'scd', status: 'working', installedOn: '2025-08-14' },
    { code: 'SCD-PAC2-0310', type: 'scd', status: 'working', installedOn: '2025-08-14' },
    { code: 'SCD-PAC2-0311', type: 'scd', status: 'working', installedOn: '2026-02-03' },
    { code: 'CUT-PAC2-0057', type: 'cutter', status: 'working', installedOn: '2025-08-14' },
  ],
}

const APPLICATIONS: Record<string, Application> = {
  [KALPANA.id]: {
    nextAction: bi('मंगळवार, 10 नोव्हें ला बँकेत या. पासबुक आणि आधार सोबत आणा.', 'Come to the bank on Tuesday, 10 Nov. Bring your passbook and Aadhaar.'),
    lg: { name: bi('गौरी पाटील', 'Gauri Patil'), role: bi('तुमच्या गटाच्या LG', 'Lead Generator for your group'), phone: '9876500041', avatar: 1 },
    stages: [
      { key: 'sourcing', title: bi('नोंदणी', 'Registered'), date: '2026-10-02', status: 'done' },
      { key: 'audit', title: bi('जागा तपासणी', 'Site check'), date: '2026-10-06', status: 'done' },
      { key: 'documents', title: bi('कागदपत्रे', 'Documents'), date: '2026-10-14', status: 'done' },
      { key: 'kyc', title: bi('KYC पूर्ण', 'KYC done'), date: '2026-10-21', status: 'done' },
      { key: 'banking', title: bi('बँक कर्ज', 'Bank loan'), status: 'now', bankStepsDone: 5, nowText: bi('आता: बँकेत बचत खाते उघडणे', 'Now: opening your savings account at the bank') },
      { key: 'install', title: bi('ड्रायर बसवणे', 'Dryer installed'), status: 'todo' },
    ],
  },
}

const NOTIFS = (): AppNotification[] => [
  { id: 'n1', date: '2026-10-22', title: bi('पुढचा हप्ता 5 नोव्हें', 'Next EMI on 5 Nov'), body: bi('4 नोव्हें पर्यंत खात्यात ₹3,250 ठेवा.', 'Keep ₹3,250 in your account by 4 Nov.'), read: S.notificationsRead, link: '/loan' },
  { id: 'n2', date: '2026-10-21', title: bi('गुणवत्ता: आले B', 'Quality: ginger B'), body: bi('त्यात कीटक आढळले. 30 सेकंदांची रील पाहा.', 'Insects were found. Watch the 30-second reel.'), read: S.notificationsRead, link: '/work/quality' },
  { id: 'n3', date: '2026-10-20', title: bi('प्रकाश सोमवारी येणार', 'Prakash visits on Monday'), body: bi('सोम, 26 ऑक्टो · सकाळी', 'Mon, 26 Oct · morning'), read: true, link: '/team' },
]

const member = () => { if (!S.session) throw new ApiError('UNAUTHORISED'); return S.session.member }

/* ------------------------------------------------------------------ the mock API */
export const mockApi: HerApi = {
  auth: {
    async requestOtp(phone) {
      await wait(400)
      const d = phone.replace(/\D/g, '').slice(-10)
      if (!PHONES[d]) throw new ApiError('NOT_REGISTERED', bi('हा नंबर नोंदलेला नाही. तुमच्या S4S टीमशी बोला.', 'This number is not registered. Please talk to your S4S team.'))
      return { sent: true, devCode: '123456' }
    },
    async verifyOtp(phone, code) {
      await wait(400)
      const d = phone.replace(/\D/g, '').slice(-10)
      if (code !== '123456' || !PHONES[d]) throw new ApiError('WRONG_CODE', bi('कोड चुकीचा आहे. पुन्हा प्रयत्न करा.', 'That code is wrong. Please try again.'))
      S.session = { token: `demo-${d}`, member: PHONES[d] }
      save()
      return S.session
    },
    async restore() { await wait(80); return S.session },
    async logout() { S.session = null; save() },
  },

  async today() {
    await wait()
    member()
    const oct = processingMonth(OCT)
    const recentDay = [...oct.days].reverse().find((d) => d.rm === 'processed')!
    const blockOf = (days: ProcessingDay[], from: string) => ({ from, to: recentDay.date, ...sumBlock(days) })
    const recent = blockOf([recentDay], recentDay.date)
    const yearDays = PROC_RAW.filter((x) => x.month.startsWith('2026')).flatMap((x) => x.days)
    const open = (S.tickets.find((t) => t.kind === 'maintenance' && t.stage < 4) as MaintenanceTicket | undefined) ?? null
    return {
      date: TODAY,
      recent: { ...recent, date: recentDay.date, isYesterday: recentDay.date === addDays(TODAY, -1), wastageLow: recent.wastagePct <= WASTE_LIMIT },
      month: blockOf(oct.days, oct.from),
      year: blockOf(yearDays, '2026-01-01'),
      grade: GRADE[OCT], earnings: { from: EARNS[OCT].from, to: EARNS[OCT].to, amount: EARN[OCT] },
      openTicket: open,
      unreadNotifications: NOTIFS().filter((n) => !n.read).length,
    }
  },
  home: {
    async weather() { await wait(150); return WEATHER },
    async dryBags() { await wait(); return dryBags() },
    async topThree() { await wait(); return topThree() },
    async stock() { await wait(); return shedStock() },
    async requestRm(r) {
      await wait(450)
      const req: RmRequest = { id: `RM-${3100 + Math.floor(Math.random() * 90)}`, ...r, createdAt: `${TODAY}T${new Date().toTimeString().slice(0, 5)}:00+05:30`, status: 'sent', to: SHED_FE }
      S.rmRequest = req; save()
      return req
    },
  },
  async acknowledgeImprovement(id) { await wait(150); if (!S.acks.includes(id)) S.acks = [...S.acks, id]; save() },
  async notifications() { await wait(150); return NOTIFS() },
  async markNotificationsRead() { S.notificationsRead = true; save() },

  async story(): Promise<Story> {
    await wait()
    const ls = learnState()
    const slots = SLOTS[OCT]
    const last = slots[slots.length - 1]
    const pick = (k: 'moisture' | 'size') => [...last.crops.map((c) => c[k])].sort().reverse()[0]
    /** SFG in the latest slot = what was dried after the slot before it, up to this slot. */
    const from = slots.length > 1 ? slots[slots.length - 2].date : MONTHS[OCT]
    const sfgKg = r1(processingMonth(OCT).days.filter((d) => d.date > from && d.date <= last.date).reduce((a, d) => a + d.crops.reduce((b, c) => b + c.sfgDispatchKg, 0), 0))
    const yearIdx = MONTHS.map((m, i) => (m.startsWith('2026') ? i : -1)).filter((i) => i >= 0)
    const deductions = (mi: number) => EARNS[mi].crops.reduce((a, c) => a + c.deduction, 0)
    const now = ls.modules.find((m) => m.status === 'now') ?? ls.modules[ls.modules.length - 1]
    const nv = ALL_VIDEOS.find((x) => x.id === ls.next?.videoId) ?? ALL_VIDEOS[0]
    const done = ls.modules.filter((m) => m.status === 'done').length
    return {
      date: TODAY, monthKg: KG[OCT], previousMonthKg: KG[OCT - 1], previousMonth: MONTHS[OCT - 1], batches: processingMonth(OCT).daysProcessed,
      quality: { date: last.date, grade: last.grade, totalBags: last.crops.reduce((a, c) => a + c.bags, 0), moisture: pick('moisture'), color: last.crops[0].color, size: pick('size'), sfgKg },
      earnings: {
        from: EARNS[OCT].from, to: EARNS[OCT].to, year: 2026, mtdNet: EARN[OCT], mtdDeduction: deductions(OCT),
        ytdNet: yearIdx.reduce((a, i) => a + EARN[i], 0), ytdDeduction: yearIdx.reduce((a, i) => a + deductions(i), 0),
      },
      learning: {
        reel: { id: nv.id, moduleId: nv.moduleId, title: biOf(nv.title), seconds: nv.seconds, xp: REEL_XP },
        module: { id: now.id, name: now.name, videos: now.total, watched: now.done },
        modulesTotal: MODULE_DEFS.length,
        top: [
          { id: 'd1', name: bi('सुनीता ताई', 'Sunita Tai'), initials: 'ST', modulesDone: 7, quizPct: 96 },
          { id: 'd2', name: bi('कविता ताई', 'Kavita Tai'), initials: 'KT', modulesDone: 6, quizPct: 92 },
          { id: 'd3', name: bi('मीना ताई', 'Meena Tai'), initials: 'MT', modulesDone: 6, quizPct: 88 },
        ],
        me: { id: 'me', name: ROHINI.callName, initials: 'RK', modulesDone: done, quizPct: 84, rank: 9, rankOf: 24 },
        climb: { modules: 1, rank: 7 },
        week: [true, true, true, true, true, true, S.todayDone > 0],
      },
      streak: 6,
      visit: { person: PEOPLE[0], date: NEXT_VISIT.date, time: NEXT_VISIT.time, slot: NEXT_VISIT.slot },
    }
  },

  work: {
    async range() { await wait(60); return { first: MONTHS[0], last: MONTHS[OCT], current: MONTHS[OCT] } },
    async processing(m) { await wait(); return processingMonth(monthIndex(m)) },
    async quality(m) { await wait(); return qualityMonth(monthIndex(m)) },
    async earnings(m) { await wait(); return EARNS[monthIndex(m)] },
  },

  async loan() { await wait(); return LOAN },
  async assets() { await wait(); return ASSETS },
  async audits() { await wait(); return AUDITS.map(auditSummary) },
  async audit(month) {
    await wait(150)
    const a = AUDITS.find((x) => x.month === month)
    if (!a) throw new ApiError('NOT_FOUND', bi('या महिन्याची तपासणी नाही', 'No audit for this month'))
    return a
  },
  async team(): Promise<TeamInfo> {
    await wait()
    return { people: PEOPLE, nextVisit: NEXT_VISIT, collectionCentre: { km: 2.4, mapsUrl: 'https://maps.google.com/?q=Pachod+collection+centre' }, ratings: S.ratings }
  },
  async rateVisit(personId, stars) { await wait(120); S.ratings = { ...S.ratings, [personId]: stars }; save() },

  learn: {
    async state() { await wait(); return learnState() },
    async module(id): Promise<ModuleDetail> {
      await wait(150)
      const m = MODULE_DEFS.find((x) => x.id === id)
      const info = learnState().modules.find((x) => x.id === id)
      if (!m || !info) throw new ApiError('NOT_FOUND')
      return {
        id: m.id, name: m.name, icon: m.icon, status: info.status, xpPerVideo: REEL_XP, xpPerRight: QUIZ_XP, passPct: PASS_PCT,
        videos: m.videos.map((x) => ({ ...x, done: videoDone(x.id) })),
        quiz: m.quiz.map(({ right: _r, tip: _t, videoId: _v, ...q }) => q),
        best: S.quizBest[m.id] != null ? { right: S.quizBest[m.id], total: m.quiz.length } : undefined,
      }
    },
    async watched(videoId) {
      await wait(120)
      let xpGained = 0
      if (!videoDone(videoId)) { S.doneVideos = [...S.doneVideos, videoId]; S.xp += REEL_XP; S.todayDone += 1; xpGained = REEL_XP; save() }
      return { xpGained, todayDone: S.todayDone, goalReady: S.todayDone >= 2 && !S.goalClaimed }
    },
    async submitQuiz(moduleId, answers): Promise<QuizResult> {
      await wait(300)
      const m = MODULE_DEFS.find((x) => x.id === moduleId)
      if (!m) throw new ApiError('NOT_FOUND')
      const wasDone = passed(m) && m.videos.every((x) => videoDone(x.id))
      const review = m.quiz.map((q) => ({ questionId: q.id, chosen: answers[q.id] ?? '', rightId: q.right, correct: answers[q.id] === q.right, ...(answers[q.id] === q.right ? {} : { tip: q.tip, videoId: q.videoId }) }))
      const right = review.filter((x) => x.correct).length
      const best = S.quizBest[m.id] ?? 0
      const xpGained = Math.max(0, right - best) * QUIZ_XP
      if (right > best) { S.quizBest = { ...S.quizBest, [m.id]: right }; S.xp += xpGained; save() }
      const ok = (right / m.quiz.length) * 100 >= PASS_PCT
      const nowDone = passed(m) && m.videos.every((x) => videoDone(x.id))
      const badge = !wasDone && nowDone && m.badgeId ? learnState().badges.find((b) => b.id === m.badgeId) : undefined
      const nextM = MODULE_DEFS.find((x) => x.id === m.id + 1)
      return { right, total: m.quiz.length, passed: ok, xpGained, review, badge, nextModuleId: ok && nextM ? nextM.id : null }
    },
    async claimGoal() { await wait(150); if (!S.goalClaimed) { S.goalClaimed = true; S.xp += 50; save() } return { xp: S.xp } },
  },

  help: {
    async info() { await wait(60); return { helplinePhone: '18001234567', hours: bi('सकाळी 8 ते रात्री 8 · सर्व दिवस', '8 am – 8 pm · every day') } },
    async tickets() { await wait(); return S.tickets },
    async ticket(id) { await wait(120); return S.tickets.find((t) => t.id === id) ?? null },
    async raise(t: NewTicket) {
      await wait(500)
      const n = 2400 + S.tickets.filter((x) => x.kind === 'maintenance').length
      const ticket: MaintenanceTicket = {
        kind: 'maintenance', id: `T-${n}`, issues: t.issues, details: t.details?.trim() || undefined, urgency: t.urgency, createdAt: `${TODAY}T${new Date().toTimeString().slice(0, 5)}:00+05:30`, stage: 2,
        technician: { name: bi('सचिन काळे', 'Sachin Kale'), initials: 'SK', phone: '9876500011' },
        visit: { date: addDays(TODAY, t.urgency === 'stopped' ? 0 : 1), slot: t.urgency === 'stopped' ? bi('आज दुपारी', 'this afternoon') : bi('सकाळी', 'morning') },
        media: { photos: t.photos.length, video: !!t.video, voiceSeconds: t.voiceSeconds },
      }
      S.tickets = [ticket, ...S.tickets]
      save()
      return ticket
    },
    async complain(c: NewComplaint) {
      await wait(450)
      const p = PEOPLE.find((x) => x.id === c.personId)
      if (!p) throw new ApiError('NOT_FOUND')
      const ticket: PersonComplaint = {
        kind: 'complaint', id: `C-${1040 + S.tickets.filter((x) => x.kind === 'complaint').length}`, about: { personId: p.id, name: p.name, roleCode: p.roleCode }, type: c.type,
        text: c.text?.trim() || undefined, createdAt: `${TODAY}T${new Date().toTimeString().slice(0, 5)}:00+05:30`, stage: 1, media: { photos: 0, video: false, voiceSeconds: c.voiceSeconds },
      }
      S.tickets = [ticket, ...S.tickets]
      save()
      return ticket
    },
    async feedback(id, value) { await wait(150); S.tickets = S.tickets.map((t) => (t.id === id && t.kind === 'maintenance' ? { ...t, feedback: value } : t)); save() },
  },

  async application() {
    await wait()
    const m = member()
    return APPLICATIONS[m.id] ?? {
      nextAction: bi('तुमचा ड्रायर चालू आहे. शुभेच्छा!', 'Your dryer is live. Best wishes!'),
      lg: { name: bi('गौरी पाटील', 'Gauri Patil'), role: bi('तुमच्या गटाच्या LG', 'Lead Generator for your group'), phone: '9876500041', avatar: 1 },
      stages: [
        { key: 'sourcing', title: bi('नोंदणी', 'Registered'), date: '2025-07-04', status: 'done' },
        { key: 'audit', title: bi('जागा तपासणी', 'Site check'), date: '2025-07-09', status: 'done' },
        { key: 'documents', title: bi('कागदपत्रे', 'Documents'), date: '2025-07-15', status: 'done' },
        { key: 'kyc', title: bi('KYC पूर्ण', 'KYC done'), date: '2025-07-22', status: 'done' },
        { key: 'banking', title: bi('बँक कर्ज', 'Bank loan'), date: '2025-08-06', status: 'done' },
        { key: 'install', title: bi('ड्रायर बसवणे', 'Dryer installed'), date: '2025-08-14', status: 'done' },
      ],
    }
  },
}
