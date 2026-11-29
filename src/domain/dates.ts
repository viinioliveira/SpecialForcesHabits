import { addDays as addDaysFns, format, getDay, parseISO, startOfWeek } from 'date-fns'
import type { ISODate } from './types'

const fmt = (d: Date): ISODate => format(d, 'yyyy-MM-dd')

/** Data de hoje no fuso local do aparelho (nunca via toISOString, que usa UTC). */
export function todayISO(now: Date = new Date()): ISODate {
  return fmt(now)
}

export function addDays(d: ISODate, n: number): ISODate {
  return fmt(addDaysFns(parseISO(d), n))
}

/** 0 = domingo … 6 = sábado */
export function weekday(d: ISODate): number {
  return getDay(parseISO(d))
}

/** Segunda-feira da semana de `d`. */
export function weekStart(d: ISODate): ISODate {
  return fmt(startOfWeek(parseISO(d), { weekStartsOn: 1 }))
}

/** Hoje, ontem e anteontem podem ser editados. */
export function isEditable(d: ISODate, today: ISODate): boolean {
  return d <= today && d >= addDays(today, -2)
}

/** Dia anterior à janela de edição: resultado definitivo. */
export function isClosed(d: ISODate, today: ISODate): boolean {
  return d < addDays(today, -2)
}

export function eachDay(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
