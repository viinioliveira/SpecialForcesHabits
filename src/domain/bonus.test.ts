import { expect, test } from 'vitest'
import { BONUS_MAX, BONUS_MIN, BONUS_SINCE, dailyBonus } from './bonus'
import { addDays, eachDay } from './dates'
import { dayScore } from './scoring'
import type { AppData, Habit } from './types'

const habit = (id: string): Habit => ({
  id, name: id, specialtyId: 's', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6],
  goals: [{ validFrom: '2026-11-01', value: 1 }], createdAt: '2026-11-01',
})
const data: AppData = { specialties: [], habits: ['a', 'b', 'c'].map(habit), entries: [], leaves: [] }

test('não há bônus antes do lançamento do recurso', () => {
  expect(dailyBonus(data, addDays(BONUS_SINCE, -1))).toBeNull()
})

test('sorteio é determinístico, varia entre os dias e fica na faixa', () => {
  const days = eachDay(BONUS_SINCE, addDays(BONUS_SINCE, 59))
  const picks = days.map((d) => dailyBonus(data, d)!)
  expect(days.map((d) => dailyBonus(data, d))).toEqual(picks)
  expect(new Set(picks.map((p) => p.habitId)).size).toBe(3)
  for (const p of picks) expect(p.points).toBeGreaterThanOrEqual(BONUS_MIN)
  for (const p of picks) expect(p.points).toBeLessThanOrEqual(BONUS_MAX)
})

test('cumprir o hábito bônus soma os pontos extras no dia', () => {
  const date = BONUS_SINCE
  const b = dailyBonus(data, date)!
  const withEntry = { ...data, entries: [{ habitId: b.habitId, date, value: 1 }] }
  const s = dayScore(withEntry, date, date)
  expect(s.bonus).toMatchObject({ habitId: b.habitId, earned: true })
  expect(s.merit).toBe(2 + b.points)
})
