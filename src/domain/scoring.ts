import { dailyBonus, type DailyBonus } from './bonus'
import { isClosed, weekday } from './dates'
import type { AppData, Habit, ISODate } from './types'

export type HabitStatus = 'met' | 'partial' | 'missed'

export interface HabitResult {
  status: HabitStatus
  ratio: number
  merit: 2 | 0 | -2
}

export interface DayScore {
  merit: number
  perfect: boolean
  onLeave: boolean
  /** Missão bônus sorteada para o dia (se houver) e se foi conquistada. */
  bonus: (DailyBonus & { earned: boolean }) | null
  results: { habitId: string; status: HabitStatus; merit: number }[]
}

export const PERFECT_DAY_BONUS = 3
export const PERFECT_WEEK_BONUS = 10

/** Meta vigente em `date`: versão com maior validFrom ≤ date (ou a primeira). */
export function goalOn(habit: Habit, date: ISODate): number {
  const sorted = [...habit.goals].sort((a, b) => a.validFrom.localeCompare(b.validFrom))
  let goal = sorted[0]?.value ?? 1
  for (const g of sorted) if (g.validFrom <= date) goal = g.value
  return goal
}

export function isActiveOn(habit: Habit, date: ISODate): boolean {
  if (date < habit.createdAt) return false
  if (habit.archivedAt && date >= habit.archivedAt) return false
  return habit.weekdays.includes(weekday(date))
}

export function habitResult(habit: Habit, date: ISODate, value: number | undefined): HabitResult {
  if (habit.kind === 'yesno') {
    return value === 1 ? { status: 'met', ratio: 1, merit: 2 } : { status: 'missed', ratio: 0, merit: -2 }
  }
  const goal = goalOn(habit, date)
  const ratio = goal > 0 ? (value ?? 0) / goal : 0
  if (ratio >= 1) return { status: 'met', ratio, merit: 2 }
  if (ratio >= 0.5) return { status: 'partial', ratio, merit: 0 }
  return { status: 'missed', ratio, merit: -2 }
}

export const entryKey = (habitId: string, date: ISODate) => `${habitId}|${date}`

export function indexEntries(data: AppData): Map<string, number> {
  const m = new Map<string, number>()
  for (const e of data.entries) m.set(entryKey(e.habitId, e.date), e.value)
  return m
}

export function dayScore(
  data: AppData,
  date: ISODate,
  today: ISODate,
  entries: Map<string, number> = indexEntries(data),
  leaves: Set<ISODate> = new Set(data.leaves.map((l) => l.date)),
): DayScore {
  if (leaves.has(date)) return { merit: 0, perfect: false, onLeave: true, bonus: null, results: [] }
  const closed = isClosed(date, today)
  const results = data.habits
    .filter((h) => isActiveOn(h, date))
    .map((h) => {
      const r = habitResult(h, date, entries.get(entryKey(h.id, date)))
      return { habitId: h.id, status: r.status, merit: closed ? r.merit : Math.max(0, r.merit) }
    })
  const perfect = results.length > 0 && results.every((r) => r.status === 'met')
  const drawn = dailyBonus(data, date)
  const bonus = drawn
    ? { ...drawn, earned: results.some((r) => r.habitId === drawn.habitId && r.status === 'met') }
    : null
  const merit =
    results.reduce((s, r) => s + r.merit, 0) + (perfect ? PERFECT_DAY_BONUS : 0) + (bonus?.earned ? bonus.points : 0)
  return { merit, perfect, onLeave: false, bonus, results }
}
