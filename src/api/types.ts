/**
 * Surya Path (her app) · data contract.
 * Every screen reads and writes ONLY through `HerApi` (see ./index.ts).
 * Your backend implements these shapes; docs/BACKEND-CONTRACT.md maps each method to a REST endpoint.
 *
 * Conventions
 * - Dates are ISO strings: "2026-10-22" (days) or full ISO timestamps (events).
 * - Money is a number in rupees (no paise). Weights are kg as numbers.
 * - Copy that the backend owns (messages, reel titles, names) comes as a Bi pair { mr, en }.
 * - IDs and phone numbers arrive already masked where they are shown (the app never needs full IDs).
 */
import type { Bi, BrandIconName, Grade } from '@s4s/ui'

export type { Grade }
export type CropKey = 'onion' | 'ginger' | 'garlic'

/* ------------------------------------------------------------------ auth + profile */
export interface Member {
  id: string
  meCode: string                      // "ME-0816"
  name: Bi                            // "रोहिणी काळे" / "Rohini Kale"
  callName: Bi                        // how the app greets her: "रोहिणी ताई"
  village: Bi
  groupName: Bi                       // "पाचोड-2"
  role: Bi                            // "गट प्रमुख" / "Group leader"
  phoneMasked: string                 // "98••• ••210"
  avatar: number                      // 1–5, one of the women in the S4S icon set
  status: 'onboarding' | 'live'       // onboarding → only "My application" until her machine is live
  joinedOn: string
  groupCode: string
}
export interface Session { token: string; member: Member }

/* ------------------------------------------------------------------ improvements (My quality → My improvements) */
export interface Improvement {
  id: string
  crop: CropKey
  date: string
  grade: Grade
  message: Bi                         // "त्यात कीटक आढळले, म्हणून तुमचा परिसर स्वच्छ ठेवा."
  /** V2: what went wrong, in one short line ("5 of 10 bags were moist"), shown above the message on the Quality tab. */
  issue?: Bi
  reelId?: string
  reelSeconds?: number
  acknowledged: boolean
}
/** One block of processing figures: the recent day, the month to date, or the year to date. */
export interface ProcessedBlock { from: string; to: string; processedKg: number; wastagePct: number; daysProcessed: number; sfgDispatchKg: number }
export interface TodaySummary {
  date: string                        // today (the app's clock)
  /** The last day she processed: yesterday, or the last processed date before it. */
  recent: ProcessedBlock & { date: string; isYesterday: boolean; wastageLow: boolean }
  month: ProcessedBlock               // 1st of this month → recent.date
  year: ProcessedBlock                // 1 Jan → recent.date
  grade: Grade
  earnings: { from: string; to: string; amount: number }
  /** Latest maintenance issue that is not fixed yet; null shows "Maintenance issue" on Home, otherwise "Track". */
  openTicket: MaintenanceTicket | null
  unreadNotifications: number
}
/* ---- V3 Home cards */
export type WeatherIcon = 'sun' | 'partly' | 'cloud' | 'rain' | 'storm'
export interface WeatherDay { date: string; icon: WeatherIcon; maxC: number; minC: number; rainPct: number }
/** H-1: 7 days from today (days[0] = today). The app shows 3 at a time and scrolls; a day at or over `alertAtPct` rain shows the rain alert. */
export interface Weather { place: Bi; days: WeatherDay[]; alertAtPct: number }

/** H-2: raw RM in → processed → SFG bags for one crop, month to date. */
export interface CropFlow {
  crop: CropKey; rawInKg: number; processedKg: number; sfgKg: number; bags: number
  wasteKg: number; wastePct: number; trips: number; cleanTrips: number; insectRejections: number
}
export interface DryBags { from: string; to: string; crops: CropFlow[] }

/** H-3: one person on the cluster board (month to date). */
export interface BoardRow {
  id: string; name: Bi; initials: string
  qualityScore: number                // 0–100
  grade: Grade; aBagsPct: number      // share of her bags graded A
  daysWorked: number; daysTotal: number
}
export interface TopThree { cluster: Bi; month: string; top: BoardRow[]; me: BoardRow & { rank: number; rankOf: number }; targetDaysPct: number; gradeATargetPct: number }

/** H-4: what is in her shed right now, and the RM request to her FE. */
export type RmWhen = 'today_evening' | 'tomorrow_morning' | 'in_2_days'
export interface RmRequest { id: string; crop: CropKey; kg: number; when: RmWhen; createdAt: string; status: 'sent' | 'accepted' | 'delivered'; to: { name: Bi; phone: string } }
export interface NewRmRequest { crop: CropKey; kg: number; when: RmWhen }
export interface ShedStock {
  asOf: string                        // ISO timestamp of the reading
  raw: { crop: CropKey; kg: number; capacityKg: number; dailyUseKg: number; thresholdKg: number }[]
  sfg: { kg: number; bags: number; nextPickup?: string }
  /** V4: kilos in one crate. The order sheet fills a container with one box per crate as she adds kilos. */
  crateKg: number
  /** The FE the request goes to. */
  fe: { name: Bi; phone: string }
  pendingRequest: RmRequest | null
  presetsKg: number[]                 // quick amounts on the order sheet
}

export interface AppNotification { id: string; date: string; title: Bi; body: Bi; read: boolean; link?: string }

/** V3 story: greeting · processing · SFG batch vs the last one · reels and learning board · upcoming visit. */
export interface LearnBoardRow { id: string; name: Bi; initials: string; modulesDone: number; quizPct: number }
export interface Story {
  date: string                        // today, so the app shows the story once a day
  /** V4 screen 2 (processed quantity): kilos this month vs last, batches. Screen 1 sums up every screen in one card. */
  monthKg: number
  previousMonthKg: number
  previousMonth: string               // "2026-09-01"
  batches: number
  /** V4 screen 3 (the V2 quality screen + SFG quantity): her latest SFG slot. */
  quality: { date: string; grade: Grade; totalBags: number; moisture: Grade; color: ColorGrade; size: Grade; sfgKg: number }
  /** V4 screen 4 (back from V2): earnings after deduction, this month and this year. */
  earnings: { from: string; to: string; year: number; mtdNet: number; mtdDeduction: number; ytdNet: number; ytdDeduction: number }
  /** V4 screen 5: the next short video and its XP, the module she is on, the module board (top 3 + her place). */
  learning: {
    reel: { id: string; moduleId: number; title: Bi; seconds: number; xp: number }
    module: { id: number; name: Bi; videos: number; watched: number }
    modulesTotal: number
    top: LearnBoardRow[]
    me: LearnBoardRow & { rank: number; rankOf: number }
    /** "Finish 1 more module and you move up to #7". Leave out when she is already in the top 3. */
    climb?: { modules: number; rank: number }
    /** The last 7 days, oldest first, true when she watched a video that day. Today is last. */
    week: boolean[]
  }
  streak: number
  /** V4 screen 6: who is coming, when (date + time). */
  visit: { person: Person; date: string; time: string; slot: Bi }
}

/* ------------------------------------------------------------------ work (3 tabs) */
/** RM status of a day, for the colour-coded calendar: processed (green) · RM idle (yellow) · no RM (red) · V3: weather off (blue). */
export type RmStatus = 'processed' | 'idle' | 'none' | 'weather'
export interface CropProcessing {
  crop: CropKey
  openingKg: number                   // RM stock at the start of the day
  inwardKg: number                    // RM received
  rmInKg: number                      // RM taken into the dryer (processed + wastage)
  rmProcessedKg: number               // RM processed
  sfgDispatchKg: number
  closingKg: number                   // opening + inward − taken in
  wastagePct: number                  // (rmIn − processed) / rmIn
}
export interface ProcessingDay { date: string; rm: RmStatus; crops: CropProcessing[] }  // crops: [] unless rm = processed
/** Per-crop totals for a period (MTD or YTD). openingKg = stock on the first day, closingKg = stock on the last. */
export type CropTotals = CropProcessing
export interface ProcessingMonth {
  month: string; from: string; to: string
  processedKg: number; wastagePct: number; daysProcessed: number; daysRmPresent: number
  wastageLimitPct: number             // SOP standard, drawn as a marker on the wastage bar
  days: ProcessingDay[]
  mtd: CropTotals[]
  ytd: { from: string; to: string; processedKg: number; wastagePct: number; daysProcessed: number; crops: CropTotals[] }
}

export type ColorGrade = Grade | 'D'
export interface CropQuality {
  crop: CropKey; grade: Grade; bags: number; wetBags: number
  bagsByGrade: { a: number; b: number; c: number }
  moisture: Grade; color: ColorGrade; size: Grade
  issue?: Bi; recommendation?: Bi
}
/** V3: `score` is the slot's quality score (0–100); grade A ≥ 85, B ≥ 70, C below. */
export interface QualitySlot { id: string; date: string; grade: Grade; score: number; crops: CropQuality[] }
export interface CommodityGrades { crop: CropKey; a: number; b: number; c: number }
export interface QualityMonth {
  month: string; from: string; to: string
  grade: Grade; rank: number; rankOf: number
  score: number                       // V3: month quality score (0–100)
  slots: QualitySlot[]
  /** V3 (W-3): month-on-month quality score, up to 6 months ending with this one, oldest first. */
  trend: { month: string; score: number; grade: Grade }[]
  gradeBands?: { label: string; min: number }[]
  /** V2: "My improvements" on the Quality tab: one card per crop that missed grade A in a slot this month, newest first. */
  improvements: Improvement[]
  mtd: CommodityGrades[]
  ytd: { from: string; to: string; grade: Grade; rank: number; rankOf: number; crops: CommodityGrades[] }
}

export interface CropEarnings { crop: CropKey; kg: number; processing: number; electricity: number; quality: number; deduction: number; deductionNote?: Bi }
export interface EarningsMonth {
  month: string; from: string; to: string; kgProcessed: number; yearToDate: number; crops: CropEarnings[]
  /** V3 (W-4): net earnings (all crops) of up to 6 months ending with this one, oldest first. The month before gives "↑ ₹540 more than September". */
  trend: { month: string; net: number }[]
}
/** Months she has data for, and the current month (for "Current month" in the dropdown). */
export interface WorkRange { first: string; last: string; current: string }

/* ------------------------------------------------------------------ loan */
export type EmiStatus = 'on_track' | 'due_soon' | 'overdue'
export interface EmiRecord { month: string; paidOn: string; status: 'paid' | 'late'; lateFee: number }
export interface SubsidyStage { label: Bi; detail: Bi; date?: string }
export interface Loan {
  principal: number; outstanding: number; emiAmount: number
  emisPaid: number; emisTotal: number
  nextEmiDate: string; keepBy: string; status: EmiStatus
  history: EmiRecord[]                // last 6
  loanDeskPhone: string
  subsidy: { amount: number; percent: number; current: number; stages: SubsidyStage[]; balanceAfter: number }
}

/** V3 (L-2): her machines by type, each with its unique code. */
export type MachineType = 'fbd' | 'scd' | 'cutter'
export interface Machine { code: string; type: MachineType; status: 'working' | 'repair'; installedOn: string }
/** V3 (L-3): the infrastructure audit of her work place, with suggestions in the same sections. */
export type AuditRating = 'good' | 'fair' | 'poor'
export interface AuditPhoto { url: string; caption: Bi }
export interface AuditSection { key: string; title: Bi; rating: AuditRating; note?: Bi; photos: AuditPhoto[]; suggestion?: Bi; activeUnits?: number }
export interface WorkPlaceAudit {
  month: string                       // V4: audits are monthly ("2026-10-01")
  groupLeader: Bi; auditor: { name: Bi; role: Bi }; geography: Bi; inspectedOn: string; gps: { lat: number; lng: number }
  workArea: AuditSection & { areaType: Bi }
  machinery: (AuditSection & { machine: MachineType })[]
  hygiene: AuditSection
  zones: AuditSection[]               // RM storage · drying area · cutting and slicing · SFG storage
  overall: AuditRating
}
/** V4: My assets is the machines only; the audits have their own page, month by month. */
export interface Assets { machines: Machine[] }
/** V4: one line per monthly audit, newest first. */
export interface AuditSummary {
  month: string; inspectedOn: string; overall: AuditRating; auditor: Bi
  counts: Record<AuditRating, number>  // sections rated good / fair / poor
  suggestions: number
}

/* ------------------------------------------------------------------ team */
/** V4: the S4S avatars — m1–m3 men, w1–w5 women. */
export type AvatarId = 'm1' | 'm2' | 'm3' | 'w1' | 'w2' | 'w3' | 'w4' | 'w5'
/** `roleCode` FE / FC / CM. `photoUrl`, else `avatar`, shows a face; otherwise initials. */
export interface Person { id: string; name: Bi; short: Bi; initials: string; role: Bi; roleCode: 'FE' | 'FC' | 'CM'; when: Bi; phone: string; rank: number; avatar?: AvatarId; photoUrl?: string }
export interface TeamInfo {
  people: Person[]                    // ordered: FE, FC, CM
  nextVisit: { personId: string; date: string; slot: Bi }
  collectionCentre: { km: number; mapsUrl: string }
  ratings: Record<string, number>     // personId → stars she gave for the last visit
}

/* ------------------------------------------------------------------ learn */
/** V4: the short videos play in Marathi, Hindi or English. */
export type VideoLang = 'mr' | 'hi' | 'en'
export type Tri = Record<VideoLang, string>
/** A 9:16 short video. `videoUrl` per language; without one the app shows the poster and reads `script` aloud. */
export interface ShortVideo {
  id: string; title: Tri; description: Tri; script: Tri; seconds: number; icon: BrandIconName
  videoUrl?: Partial<Record<VideoLang, string>>; posterUrl?: string
  done: boolean
}
export interface QuizOption { id: string; label: Bi; icon?: BrandIconName; ban?: boolean }
export interface QuizQuestion { id: string; question: Bi; options: QuizOption[] }
/** V4: a module opened in the player: its videos (played one after another), then its quiz. */
export interface ModuleDetail {
  id: number; name: Bi; icon: BrandIconName; status: 'done' | 'now' | 'lock'
  videos: ShortVideo[]; quiz: QuizQuestion[]
  xpPerVideo: number; xpPerRight: number
  passPct: number                     // quiz score that completes the module
  best?: { right: number; total: number }
}
export interface QuizResult {
  right: number; total: number; passed: boolean; xpGained: number
  /** One line per question; wrong ones carry what to improve and the video to watch again. */
  review: { questionId: string; chosen: string; rightId: string; correct: boolean; tip?: Bi; videoId?: string }[]
  badge?: Badge                       // earned with this quiz
  nextModuleId: number | null
}
export interface ModuleInfo {
  id: number; name: Bi; icon: BrandIconName; total: number; done: number; status: 'done' | 'now' | 'lock'; badge?: string
  videos: { id: string; title: Bi; done: boolean }[]
  quiz: { total: number; passed: boolean; best?: number }
}
export interface LearnState {
  xp: number; levelMax: number; level: number; levelName: Bi; streak: number; rank: number; village: Bi
  dailyGoal: number; todayDone: number; goalClaimed: boolean
  modules: ModuleInfo[]
  /** The next video to watch. */
  next: { moduleId: number; videoId: string; title: Bi } | null
  /** V3 (LN-1): badges, earned first. V4: shown on their own page. */
  badges: Badge[]
  /** XP for watching a video to the end (50). */
  reelXp: number
}
export interface Badge { id: string; name: Bi; how: Bi; icon: BrandIconName; earnedOn?: string; progress?: { done: number; total: number } }
export interface WatchResult { xpGained: number; todayDone: number; goalReady: boolean }

/* ------------------------------------------------------------------ help */
/** V3 (section 8): maintenance issues, grouped by machine. Keys are `<machine>-<issue>`. */
export type MaintenanceIssue =
  | 'cutter-board' | 'cutter-mcb' | 'cutter-belt' | 'cutter-motor' | 'cutter-disc' | 'cutter-blade' | 'cutter-pulley' | 'cutter-handle'
  | 'fbd-fan' | 'fbd-capacitor' | 'fbd-rust' | 'fbd-colour' | 'fbd-nutbolt'
  | 'scd-rust' | 'scd-nutbolt'
/** V3 (section 9): complaint types about an FE, FC or CM. */
export type ComplaintType = 'misbehaviour' | 'reporting' | 'rm_late' | 'training' | 'no_response' | 'visit_missed' | 'wrong_info' | 'payment_delay' | 'other'

interface TicketBase {
  id: string                          // "T-2381" (maintenance) · "C-1042" (complaint)
  createdAt: string
  media: { photos: number; video: boolean; voiceSeconds: number }
}
/** Maintenance issue: stages 1 raised · 2 technician assigned · 3 on the way · 4 fixed. */
export interface MaintenanceTicket extends TicketBase {
  kind: 'maintenance'
  issues: MaintenanceIssue[]
  details?: string
  urgency: 'stopped' | 'working'
  stage: 1 | 2 | 3 | 4
  technician?: { name: Bi; initials: string; phone: string }
  visit?: { date: string; slot: Bi }
  feedback?: 'fixed' | 'problem'
}
/** Complaint about a person: stages 1 raised · 2 being looked into · 3 resolved. Goes to the S4S office, not to that person. */
export interface PersonComplaint extends TicketBase {
  kind: 'complaint'
  about: { personId: string; name: Bi; roleCode: 'FE' | 'FC' | 'CM' }
  type: ComplaintType
  text?: string                       // her description, or the "Other" text
  stage: 1 | 2 | 3
  resolution?: Bi
}
export type Ticket = MaintenanceTicket | PersonComplaint
export interface NewTicket { issues: MaintenanceIssue[]; details?: string; urgency: 'stopped' | 'working'; photos: Blob[]; video?: Blob; voice?: Blob; voiceSeconds: number }
export interface NewComplaint { personId: string; type: ComplaintType; text?: string; voice?: Blob; voiceSeconds: number }
export interface HelpInfo { helplinePhone: string; hours: Bi }

/* ------------------------------------------------------------------ my application (before she is live) */
export interface ApplicationStage { key: 'sourcing' | 'audit' | 'documents' | 'kyc' | 'banking' | 'install'; title: Bi; date?: string; status: 'done' | 'now' | 'todo'; bankStepsDone?: number; nowText?: Bi }
export interface Application { nextAction: Bi; stages: ApplicationStage[]; lg: { name: Bi; role: Bi; phone: string; avatar: number } }

/* ------------------------------------------------------------------ the API */
export interface HerApi {
  auth: {
    requestOtp(phone: string): Promise<{ sent: true; devCode?: string }>
    verifyOtp(phone: string, code: string): Promise<Session>
    restore(): Promise<Session | null>
    logout(): Promise<void>
  }
  today(): Promise<TodaySummary>
  /** V3 Home cards. */
  home: {
    weather(): Promise<Weather>
    dryBags(): Promise<DryBags>
    topThree(): Promise<TopThree>
    stock(): Promise<ShedStock>
    requestRm(r: NewRmRequest): Promise<RmRequest>
  }
  acknowledgeImprovement(id: string): Promise<void>
  notifications(): Promise<AppNotification[]>
  markNotificationsRead(): Promise<void>
  story(): Promise<Story>
  work: {
    range(): Promise<WorkRange>
    processing(month: string): Promise<ProcessingMonth>
    quality(month: string): Promise<QualityMonth>
    earnings(month: string): Promise<EarningsMonth>
  }
  loan(): Promise<Loan>
  /** V4: My assets (machines with codes). */
  assets(): Promise<Assets>
  /** V4: the monthly work-place audits, newest first, and one month's report. */
  audits(): Promise<AuditSummary[]>
  audit(month: string): Promise<WorkPlaceAudit>
  team(): Promise<TeamInfo>
  rateVisit(personId: string, stars: number): Promise<void>
  learn: {
    state(): Promise<LearnState>
    /** V4: a module with its videos and quiz. */
    module(id: number): Promise<ModuleDetail>
    /** V4: she watched a video to the end. */
    watched(videoId: string): Promise<WatchResult>
    /** V4: her answers (question id → option id) after the last question. */
    submitQuiz(moduleId: number, answers: Record<string, string>): Promise<QuizResult>
    claimGoal(): Promise<{ xp: number }>
  }
  help: {
    info(): Promise<HelpInfo>
    tickets(): Promise<Ticket[]>
    ticket(id: string): Promise<Ticket | null>
    raise(t: NewTicket): Promise<MaintenanceTicket>
    /** V3: complaint about an FE, FC or CM. */
    complain(c: NewComplaint): Promise<PersonComplaint>
    feedback(id: string, value: 'fixed' | 'problem'): Promise<void>
  }
  application(): Promise<Application>
}

/** Throw this from your API client so screens can show a friendly bilingual message. */
export class ApiError extends Error {
  code: string
  userMessage?: Bi
  constructor(code: string, userMessage?: Bi) { super(code); this.code = code; this.userMessage = userMessage }
}
