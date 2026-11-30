import { addDays, isClosed, weekStart } from './dates'
import { levelForPoints, MAX_LEVEL, minPointsForLevel } from './ranks'
import { dayScore, indexEntries, PERFECT_WEEK_BONUS } from './scoring'
import { streakRewardsByDate } from './streaks'
import type { AppData, ISODate } from './types'

export interface WeekSummary {
  start: ISODate
  merit: number
  perfect: boolean
  closed: boolean
  levelAtEnd: number
}

export interface Career {
  points: number
  level: number
  weeks: WeekSummary[]
}

/**
 * Reprocessa o histórico em ordem: promoção imediata ao atingir o mínimo;
 * rebaixamento só quando a semana fecha, no máximo um nível por semana.
 */
export function computeCareer(data: AppData, today: ISODate): Career {
  if (data.habits.length === 0) return { points: 0, level: 0, weeks: [] }
  const start = data.habits.reduce((m, h) => (h.createdAt < m ? h.createdAt : m), data.habits[0].createdAt)
  if (start > today) return { points: 0, level: 0, weeks: [] }

  const entries = indexEntries(data)
  const leaves = new Set(data.leaves.map((l) => l.date))
  const streakRewards = streakRewardsByDate(data, today)
  let points = 0
  let level = 0
  const promote = () => {
    while (level < MAX_LEVEL && points >= minPointsForLevel(level + 1)) level++
  }
  const weeks: WeekSummary[] = []

  for (let ws = weekStart(start); ws <= today; ws = addDays(ws, 7)) {
    const sunday = addDays(ws, 6)
    let merit = 0
    let anyPerfect = false
    let allOk = true
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i)
      if (d > today) { allOk = false; break }
      // dias antes do início não contam, mas a semana deixa de ser "perfeita" (precisa seg–dom inteira)
      if (d < start) { allOk = false; continue }
      const s = dayScore(data, d, today, entries, leaves)
      const before = points
      points = Math.max(0, points + s.merit + (streakRewards.get(d) ?? 0))
      merit += points - before
      promote()
      if (s.perfect) anyPerfect = true
      else if (!s.onLeave && s.results.length > 0) allOk = false
    }
    const perfect = allOk && anyPerfect && sunday <= today
    if (perfect) {
      points += PERFECT_WEEK_BONUS
      merit += PERFECT_WEEK_BONUS
      promote()
    }
    const closed = isClosed(sunday, today)
    if (closed && levelForPoints(points) < level) level--
    weeks.push({ start: ws, merit, perfect, closed, levelAtEnd: level })
  }
  return { points, level, weeks }
}
