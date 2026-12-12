import { bi, type Bi, type BrandIconName } from '@s4s/ui'
import type { ComplaintType, CropKey, MachineType, MaintenanceIssue, Ticket } from '@/api'

/**
 * Crops. V3 (W-2): each crop keeps one theme colour everywhere (chips, cards, totals, Home).
 * `color` is the mark / text colour, `tint` the soft background. Checked for colour-blind separation.
 */
export const CROPS: Record<CropKey, { name: Bi; icon: BrandIconName; color: string; tint: string }> = {
  onion: { name: bi('कांदा', 'Onion'), icon: 'r1c7', color: '#B03A70', tint: '#F8E7EF' },
  ginger: { name: bi('आले', 'Ginger'), icon: 'r1c6', color: '#A8661C', tint: '#F6EBDA' },
  garlic: { name: bi('लसूण', 'Garlic'), icon: 'r1c10', color: '#6B55A3', tint: '#ECE8F5' },
}
/** Style props that put a crop's theme on an element (`--crop`, `--crop-tint`). */
export const cropVars = (c: CropKey) => ({ ['--crop' as string]: CROPS[c].color, ['--crop-tint' as string]: CROPS[c].tint })

/** V3: her machines. */
export const MACHINES: Record<MachineType, { name: Bi; long: Bi }> = {
  cutter: { name: bi('कटर', 'Cutter'), long: bi('कटर मशीन', 'Cutter machine') },
  fbd: { name: bi('FBD', 'FBD'), long: bi('FBD ड्रायर', 'FBD dryer') },
  scd: { name: bi('SCD', 'SCD'), long: bi('सोलर ड्रायर (SCD)', 'Solar dryer (SCD)') },
}

/** V3 (section 8): maintenance issues, grouped by machine, in the order of the brief. */
export const ISSUES: Record<MachineType, { key: MaintenanceIssue; name: Bi }[]> = {
  cutter: [
    { key: 'cutter-board', name: bi('कटर बोर्ड (स्विच / सॉकेट)', 'Cutter board (switch / socket)') },
    { key: 'cutter-mcb', name: bi('कटर MCB', 'Cutter MCB') },
    { key: 'cutter-belt', name: bi('कटर बेल्ट', 'Cutter belt') },
    { key: 'cutter-motor', name: bi('मोटर', 'Motor') },
    { key: 'cutter-disc', name: bi('डिस्क (4 MM / 6 MM)', 'Disc (4 mm / 6 mm)') },
    { key: 'cutter-blade', name: bi('पात्याला धार', 'Blade sharpening') },
    { key: 'cutter-pulley', name: bi('पुली', 'Pulley') },
    { key: 'cutter-handle', name: bi('हँडल (माल दाबणे)', 'Handle (material press)') },
  ],
  fbd: [
    { key: 'fbd-fan', name: bi('FBD पंखा', 'FBD fan') },
    { key: 'fbd-capacitor', name: bi('कॅपॅसिटर', 'Capacitor') },
    { key: 'fbd-rust', name: bi('गंज', 'Rusting') },
    { key: 'fbd-colour', name: bi('रंग बदलला', 'Colour change') },
    { key: 'fbd-nutbolt', name: bi('FBD नट बोल्ट', 'FBD nut bolt') },
  ],
  scd: [
    { key: 'scd-rust', name: bi('गंज', 'Rusting') },
    { key: 'scd-nutbolt', name: bi('नट बोल्ट', 'Nut bolt') },
  ],
}
export const ISSUE_NAME = Object.fromEntries(Object.values(ISSUES).flat().map((x) => [x.key, x.name])) as Record<MaintenanceIssue, Bi>
export const machineOf = (k: MaintenanceIssue) => k.split('-')[0] as MachineType

/** "FBD · FBD fan", or "FBD · FBD fan + 2 more". */
export function issuesLabel(issues: MaintenanceIssue[], lang: 'mr' | 'en') {
  const first = issues[0]
  if (!first) return ''
  const one = `${MACHINES[machineOf(first)].name[lang]} · ${ISSUE_NAME[first][lang]}`
  if (issues.length <= 1) return one
  return lang === 'mr' ? `${one} + आणखी ${issues.length - 1}` : `${one} + ${issues.length - 1} more`
}

/** V3 (section 9): complaint types about an FE, FC or CM. */
export const COMPLAINT_TYPES: { key: ComplaintType; name: Bi }[] = [
  { key: 'misbehaviour', name: bi('गैरवर्तन', 'Misbehaviour') },
  { key: 'reporting', name: bi('रिपोर्टिंगमध्ये अडचण', 'Reporting issue') },
  { key: 'rm_late', name: bi('RM वेळेवर मिळाला नाही', 'RM not provided on time') },
  { key: 'training', name: bi('योग्य प्रशिक्षण दिले नाही', 'Not provided proper training') },
  { key: 'no_response', name: bi('फोन / मेसेजला उत्तर नाही', 'Not responding to calls or messages') },
  { key: 'visit_missed', name: bi('भेट चुकली किंवा उशीर', 'Missed or delayed visit') },
  { key: 'wrong_info', name: bi('चुकीची / अपूर्ण माहिती दिली', 'Incorrect or incomplete information given') },
  { key: 'payment_delay', name: bi('पेमेंटला उशीर', 'Delay in payment') },
  { key: 'other', name: bi('इतर', 'Other') },
]
export const COMPLAINT_NAME = Object.fromEntries(COMPLAINT_TYPES.map((x) => [x.key, x.name])) as Record<ComplaintType, Bi>

/** One line that names a ticket in lists and on Home. */
export const ticketTitle = (tk: Ticket, lang: 'mr' | 'en') =>
  tk.kind === 'maintenance' ? issuesLabel(tk.issues, lang) : `${tk.about.roleCode} · ${COMPLAINT_NAME[tk.type][lang]}`

/** "10:30 am" / "10:30" (Marathi uses the slot word, e.g. सकाळी). Latin digits, like every other number in the app. */
export function clock(hhmm: string, lang: 'mr' | 'en') {
  if (!hhmm || !hhmm.includes(':')) return hhmm || ''
  const [H, M] = hhmm.split(':').map(Number)
  const h = ((H + 11) % 12) + 1
  const mm = String(M).padStart(2, '0')
  return lang === 'mr' ? `${h}:${mm}` : `${h}:${mm} ${H < 12 ? 'am' : 'pm'}`
}
/** Clock time of an ISO timestamp as written (no timezone shift). */
export const clockOf = (iso: string, lang: 'mr' | 'en') => clock(iso.slice(11, 16), lang)
