import { addDays, eachDay, isClosed } from './dates'
import { entryKey, habitResult, indexEntries, isActiveOn } from './scoring'
import type { AppData, Habit, ISODate } from './types'

/** Abaixo disso não há meta (evita "prêmio diário" disfarçado). */
export const MIN_STREAK_GOAL = 3
export const STREAK_REWARD_CAP = 50
export const STREAK_GOAL_PRESETS = [7, 14, 30, 60, 100] as const

export type DayMark = 'met' | 'partial' | 'missed' | 'pending' | 'off' | 'leave' | 'future' | 'before'

export interface StreakReward {
  date: ISODate
  points: number
  goal: number
}

export interface HabitStreak {
  habitId: string
  current: number
  best: number
  /** Meta de ofensiva vigente hoje (0 = sem meta). */
  goal: number
  /** Dias que faltam para o próximo prêmio. */
  toNextReward: number | null
  doneToday: boolean
  /** Hoje é dia do hábito, ainda não foi cumprido e há ofensiva em jogo. */
  atRisk: boolean
  rewards: StreakReward[]
  /** Cumpridos / avaliados nos últimos 30 dias. */
  last30: { met: number; total: number }
}

export interface OverallStreak {
  current: number
  best: number
  doneToday: boolean
}

/** Meta de ofensiva vigente em `date` (0 = nenhuma). */
export function streakGoalOn(habit: Habit, date: ISODate): number {
  let goal = 0
  const sorted = [...(habit.streakGoals ?? [])].sort((a, b) => a.validFrom.localeCompare(b.validFrom))
  for (const g of sorted) if (g.validFrom <= date) goal = g.value
  return goal >= MIN_STREAK_GOAL ? Math.floor(goal) : 0
}

/** Prêmio em pontos de carreira ao completar um ciclo da meta: 1 pt por dia da meta, com teto. */
export function streakReward(goal: number): number {
  return Math.min(STREAK_REWARD_CAP, goal)
}

export function dayMark(
  habit: Habit,
  date: ISODate,
  today: ISODate,
  entries: Map<string, number>,
  leaves: Set<ISODate>,
): DayMark {
  if (date > today) return 'future'
  if (date < habit.createdAt) return 'before'
  if (!isActiveOn(habit, date)) return 'off'
  if (leaves.has(date)) return 'leave'
  const value = entries.get(entryKey(habit.id, date))
  const r = habitResult(habit, date, value)
  if (r.status === 'met') return 'met'
  if (habit.kind === 'yesno' && value === 0) return 'missed'
  if (!isClosed(date, today)) return value === undefined ? 'pending' : 'partial'
  return r.status
}

export function habitStreak(
  habit: Habit,
  today: ISODate,
  entries: Map<string, number>,
  leaves: Set<ISODate>,
): HabitStreak {
  let run = 0
  let best = 0
  const rewards: StreakReward[] = []
  const since30 = addDays(today, -29)
  const last30 = { met: 0, total: 0 }
  let todayMark: DayMark = 'off'

  if (habit.createdAt <= today) {
    for (const d of eachDay(habit.createdAt, today)) {
      const m = dayMark(habit, d, today, entries, leaves)
      if (d === today) todayMark = m
      if (d >= since30 && (m === 'met' || m === 'missed' || (m === 'partial' && isClosed(d, today)))) {
        last30.total++
        if (m === 'met') last30.met++
      }
      if (m === 'met') {
        run++
        best = Math.max(best, run)
        const goal = streakGoalOn(habit, d)
        if (goal > 0 && run % goal === 0) rewards.push({ date: d, points: streakReward(goal), goal })
      } else if (m === 'missed' || m === 'partial') {
        // "partial" só aparece em dia aberto se ainda pode virar "met": não quebra
        if (m === 'missed' || isClosed(d, today)) run = 0
      }
    }
  }
  const goal = streakGoalOn(habit, today)
  const doneToday = todayMark === 'met'
  return {
    habitId: habit.id,
    current: run,
    best,
    goal,
    toNextReward: goal > 0 ? goal - (run % goal) : null,
    doneToday,
    atRisk: run > 0 && (todayMark === 'pending' || todayMark === 'partial'),
    rewards,
    last30,
  }
}

export function computeStreaks(data: AppData, today: ISODate): HabitStreak[] {
  const entries = indexEntries(data)
  const leaves = new Set(data.leaves.map((l) => l.date))
  return data.habits.map((h) => habitStreak(h, today, entries, leaves))
}

/** Prêmios de ofensiva por dia, para somar à carreira. */
export function streakRewardsByDate(data: AppData, today: ISODate): Map<ISODate, number> {
  const out = new Map<ISODate, number>()
  for (const s of computeStreaks(data, today))
    for (const r of s.rewards) out.set(r.date, (out.get(r.date) ?? 0) + r.points)
  return out
}

/**
 * Ofensiva geral: dias seguidos com pelo menos um hábito cumprido.
 * Licença e dias sem hábito não contam nem quebram; dias ainda editáveis só quebram depois de fechar.
 */
export function overallStreak(data: AppData, today: ISODate): OverallStreak {
  if (data.habits.length === 0) return { current: 0, best: 0, doneToday: false }
  const entries = indexEntries(data)
  const leaves = new Set(data.leaves.map((l) => l.date))
  const start = data.habits.reduce((m, h) => (h.createdAt < m ? h.createdAt : m), data.habits[0].createdAt)
  let run = 0
  let best = 0
  let doneToday = false
  if (start > today) return { current: 0, best: 0, doneToday }
  for (const d of eachDay(start, today)) {
    const marks = data.habits.map((h) => dayMark(h, d, today, entries, leaves))
    const any = marks.some((m) => m === 'met')
    const evaluated = marks.some((m) => m !== 'off' && m !== 'before' && m !== 'leave')
    if (any) {
      run++
      best = Math.max(best, run)
      if (d === today) doneToday = true
    } else if (evaluated && isClosed(d, today)) {
      run = 0
    }
  }
  return { current: run, best, doneToday }
}
