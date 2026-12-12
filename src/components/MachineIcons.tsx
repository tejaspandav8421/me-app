import { Bolt, CircleDot, Cog, Disc3, Droplets, Fan, Hand, Palette, PlugZap, RefreshCw, Scissors, Sun, ToggleRight, Zap, type LucideIcon } from 'lucide-react'
import type { MachineType, MaintenanceIssue } from '@/api'

/** One picture per machine (FBD has a blower, SCD is the solar dryer, the cutter slices). */
export const MACHINE_ICON: Record<MachineType, LucideIcon> = { cutter: Scissors, fbd: Fan, scd: Sun }

/** A picture per maintenance issue, so the tiles can be read without reading. */
export const ISSUE_ICON: Record<MaintenanceIssue, LucideIcon> = {
  'cutter-board': PlugZap, 'cutter-mcb': ToggleRight, 'cutter-belt': RefreshCw, 'cutter-motor': Cog, 'cutter-disc': Disc3,
  'cutter-blade': Scissors, 'cutter-pulley': CircleDot, 'cutter-handle': Hand,
  'fbd-fan': Fan, 'fbd-capacitor': Zap, 'fbd-rust': Droplets, 'fbd-colour': Palette, 'fbd-nutbolt': Bolt,
  'scd-rust': Droplets, 'scd-nutbolt': Bolt,
}
