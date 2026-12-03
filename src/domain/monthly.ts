import { endOfMonth, format, parseISO } from 'date-fns'
import { addDays, eachDay } from './dates'
import { dayMark, type DayMark } from './streaks'
import type { Habit, ISODate } from './types'

export interface MonthCounts {
  /** Meta cumprida. */
  done: number
  /** Fez parte (50–99%), dia já fechado. */
  partial: number
  /** Não fez (abaixo de 50%, "Não", ou sem registro em dia fechado). */
  missed: number
  /** Ainda pode ser lançado (hoje, ontem, anteontem). */
  pending: number
  /** Dias programados no mês até hoje, sem licença. */
  scheduled: number
}

/** Primeiro dia do mês de `date` (yyyy-MM-01). */
export const monthOf = (date: ISODate): ISODate => `${date.slice(0, 7)}-01`

export function shiftMonth(month: ISODate, n: number): ISODate {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return format(d, 'yyyy-MM-01')
}

export function monthDays(month: ISODate): ISODate[] {
  return eachDay(month, format(endOfMonth(parseISO(month)), 'yyyy-MM-dd'))
}

export function countMarks(marks: DayMark[]): MonthCounts {
  const c: MonthCounts = { done: 0, partial: 0, missed: 0, pending: 0, scheduled: 0 }
  for (const m of marks) {
    if (m === 'met') c.done++
    else if (m === 'partial') c.partial++
    else if (m === 'missed') c.missed++
    else if (m === 'pending') c.pending++
    else continue
    c.scheduled++
  }
  return c
}

/** Marcas de um hábito em cada dia do mês. Parcial em dia ainda aberto conta como pendente. */
export function habitMonthMarks(
  habit: Habit,
  month: ISODate,
  today: ISODate,
  entries: Map<string, number>,
  leaves: Set<ISODate>,
): { date: ISODate; mark: DayMark }[] {
  return monthDays(month).map((date) => {
    const mark = dayMark(habit, date, today, entries, leaves)
    const openPartial = mark === 'partial' && date >= addDays(today, -2)
    return { date, mark: openPartial ? 'pending' : mark }
  })
}

export function habitMonthCounts(
  habit: Habit,
  month: ISODate,
  today: ISODate,
  entries: Map<string, number>,
  leaves: Set<ISODate>,
): MonthCounts {
  return countMarks(habitMonthMarks(habit, month, today, entries, leaves).map((d) => d.mark))
}
