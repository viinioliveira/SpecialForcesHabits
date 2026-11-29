import { eachDay, isClosed } from './dates'
import { entryKey, goalOn, indexEntries, isActiveOn } from './scoring'
import type { AppData, ISODate } from './types'

export type BadgeTier = 'none' | 'basic' | 'advanced' | 'master'

export const BADGE_THRESHOLDS = { basic: 30, advanced: 100, master: 250 } as const
export const MAX_DAILY_QUANTITY_PE = 5
export const STREAK_LENGTH = 7
export const STREAK_PE = 5

export interface SpecialistStanding {
  specialtyId: string
  points: number
  tier: BadgeTier
  nextAt: number | null
}

export function tierFor(points: number): BadgeTier {
  if (points >= BADGE_THRESHOLDS.master) return 'master'
  if (points >= BADGE_THRESHOLDS.advanced) return 'advanced'
  if (points >= BADGE_THRESHOLDS.basic) return 'basic'
  return 'none'
}

function nextThreshold(points: number): number | null {
  for (const t of [BADGE_THRESHOLDS.basic, BADGE_THRESHOLDS.advanced, BADGE_THRESHOLDS.master]) if (points < t) return t
  return null
}

export function computeSpecialist(data: AppData, today: ISODate): SpecialistStanding[] {
  const entries = indexEntries(data)
  const leaves = new Set(data.leaves.map((l) => l.date))
  const totals = new Map<string, number>(data.specialties.map((s) => [s.id, 0]))

  for (const habit of data.habits) {
    if (habit.createdAt > today) continue
    let pe = 0
    let streak = 0
    for (const d of eachDay(habit.createdAt, today)) {
      if (leaves.has(d) || !isActiveOn(habit, d)) continue
      const value = entries.get(entryKey(habit.id, d))
      if (habit.kind === 'quantity') {
        const goal = goalOn(habit, d)
        if (value !== undefined && goal > 0 && value > goal)
          pe += Math.min(MAX_DAILY_QUANTITY_PE, Math.floor(((value - goal) * 10) / goal + 1e-9))
      } else if (value === 1) {
        streak++
        if (streak % STREAK_LENGTH === 0) pe += STREAK_PE
      } else if (value === 0 || isClosed(d, today)) {
        streak = 0
      }
    }
    totals.set(habit.specialtyId, (totals.get(habit.specialtyId) ?? 0) + pe)
  }

  return [...totals].map(([specialtyId, points]) => ({
    specialtyId, points, tier: tierFor(points), nextAt: nextThreshold(points),
  }))
}
