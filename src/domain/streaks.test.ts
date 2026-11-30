import { expect, test } from 'vitest'
import { computeCareer } from './career'
import { addDays, eachDay } from './dates'
import { computeStreaks, overallStreak, streakGoalOn } from './streaks'
import type { AppData, Entry, Habit } from './types'

const START = '2026-11-02'
const yesno = (streakGoal?: number): Habit => ({
  id: 'y', name: 'Leitura', specialtyId: 's', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6],
  goals: [{ validFrom: START, value: 1 }], createdAt: START,
  ...(streakGoal ? { streakGoals: [{ validFrom: START, value: streakGoal }] } : {}),
})
const yes = (from: string, n: number, value = 1): Entry[] =>
  eachDay(from, addDays(from, n - 1)).map((date) => ({ habitId: 'y', date, value }))
const data = (habit: Habit, entries: Entry[], leaves: string[] = []): AppData => ({
  specialties: [], habits: [habit], entries, leaves: leaves.map((date) => ({ date })),
})

test('ofensiva conta dias seguidos e guarda o recorde', () => {
  const entries = [...yes(START, 5), ...yes('2026-11-08', 3)] // 07/11 sem registro (fechado) quebra
  const [s] = computeStreaks(data(yesno(), entries), '2026-11-10')
  expect(s.current).toBe(3)
  expect(s.best).toBe(5)
  expect(s.doneToday).toBe(true)
})

test('hoje pendente não quebra a ofensiva, mas fica em risco', () => {
  const [s] = computeStreaks(data(yesno(), yes(START, 4)), '2026-11-06')
  expect(s.current).toBe(4)
  expect(s.atRisk).toBe(true)
})

test('"Não" explícito quebra mesmo dentro da janela de edição', () => {
  const [s] = computeStreaks(data(yesno(), [...yes(START, 4), ...yes('2026-11-06', 1, 0)]), '2026-11-06')
  expect(s.current).toBe(0)
})

test('licença não conta nem quebra', () => {
  const entries = [...yes(START, 3), ...yes('2026-11-06', 2)]
  const [s] = computeStreaks(data(yesno(), entries, ['2026-11-05']), '2026-11-20')
  expect(s.best).toBe(5)
})

test('meta de ofensiva dá prêmio a cada ciclo completo', () => {
  const [s] = computeStreaks(data(yesno(7), yes(START, 15)), '2026-11-16')
  expect(s.rewards.map((r) => r.date)).toEqual(['2026-11-08', '2026-11-15'])
  expect(s.rewards[0].points).toBe(7)
  expect(s.toNextReward).toBe(6)
})

test('prêmio de ofensiva entra nos pontos de carreira', () => {
  const without = computeCareer(data(yesno(), yes(START, 7)), '2026-11-08').points
  const withGoal = computeCareer(data(yesno(7), yes(START, 7)), '2026-11-08').points
  expect(withGoal - without).toBe(7)
})

test('meta abaixo do mínimo é ignorada', () => {
  expect(streakGoalOn(yesno(2), START)).toBe(0)
  expect(streakGoalOn(yesno(), START)).toBe(0)
})

test('ofensiva geral: pelo menos um hábito cumprido por dia', () => {
  const o = overallStreak(data(yesno(), yes(START, 6)), '2026-11-08')
  expect(o).toEqual({ current: 6, best: 6, doneToday: false })
})
