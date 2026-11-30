import { isActiveOn } from './scoring'
import type { AppData, ISODate } from './types'

/** Bônus aleatório só vale a partir do lançamento do recurso, para não reescrever o histórico. */
export const BONUS_SINCE: ISODate = '2026-11-30'
export const BONUS_MIN = 3
export const BONUS_MAX = 6

export interface DailyBonus {
  habitId: string
  points: number
}

/** FNV-1a 32 bits: sorteio determinístico, igual em qualquer recálculo do histórico. */
function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Missão bônus do dia: um hábito ativo sorteado vale pontos extras se for cumprido. */
export function dailyBonus(data: AppData, date: ISODate): DailyBonus | null {
  if (date < BONUS_SINCE) return null
  const active = data.habits
    .filter((h) => isActiveOn(h, date))
    .map((h) => h.id)
    .sort()
  if (active.length === 0) return null
  const habitId = active[hash(`pick|${date}`) % active.length]
  const points = BONUS_MIN + (hash(`pts|${date}|${habitId}`) % (BONUS_MAX - BONUS_MIN + 1))
  return { habitId, points }
}
