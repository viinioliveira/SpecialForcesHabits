import { expect, test } from 'vitest'
import { addDays, eachDay } from './dates'
import { computeSpecialist, tierFor } from './specialist'
import type { AppData, Entry, Habit } from './types'

const TODAY = '2026-11-29'
const START = '2026-11-02'
const specialties = [{ id: 's', name: 'Física', icon: '🏃' }]

const quantity = (goal: number): Habit => ({
  id: 'q', name: 'Exercício', specialtyId: 's', kind: 'quantity', unit: 'min',
  weekdays: [0, 1, 2, 3, 4, 5, 6], goals: [{ validFrom: START, value: goal }], createdAt: START,
})
const yesno: Habit = {
  id: 'y', name: 'Comi bem', specialtyId: 's', kind: 'yesno',
  weekdays: [0, 1, 2, 3, 4, 5, 6], goals: [{ validFrom: START, value: 1 }], createdAt: START,
}

const run = (habits: Habit[], entries: Entry[], leaves: string[] = []) =>
  computeSpecialist({ specialties, habits, entries, leaves: leaves.map((date) => ({ date })) } as AppData, TODAY)[0].points

const points = (goal: number, value: number) => run([quantity(goal)], [{ habitId: 'q', date: START, value }])
const yesEntries = (from: string, n: number, value = 1): Entry[] =>
  eachDay(from, addDays(from, n - 1)).map((date) => ({ habitId: 'y', date, value }))

test('excedente de quantidade com teto', () => {
  expect(points(30, 45)).toBe(5)
  expect(points(150, 180)).toBe(2)
  expect(points(30, 300)).toBe(5)
  expect(points(30, 30)).toBe(0)
})

test('sequência de sim/não a cada 7 dias', () => {
  // até 2026-11-15; dias fechados seguintes sem registro zeram a sequência depois
  expect(run([yesno], yesEntries(START, 14))).toBe(10)
  expect(run([yesno], yesEntries(START, 6))).toBe(0)
  const broken = [...yesEntries(START, 5), ...yesEntries('2026-11-07', 1, 0), ...yesEntries('2026-11-08', 7)]
  expect(run([yesno], broken)).toBe(5)
})

test('licença não quebra a sequência', () => {
  const entries = [...yesEntries(START, 3), ...yesEntries('2026-11-06', 4)]
  expect(run([yesno], entries, ['2026-11-05'])).toBe(5)
})

test('dia aberto sem registro não quebra a sequência', () => {
  const y = { ...yesno, createdAt: '2026-11-21', goals: [{ validFrom: '2026-11-21', value: 1 }] }
  // 21–26 Sim (6 dias), 27 e 28 sem registro (abertos), 29 Sim → 7 na sequência
  const entries = [...yesEntries('2026-11-21', 6), { habitId: 'y', date: TODAY, value: 1 }]
  expect(run([y], entries)).toBe(5)
})

test('níveis de brevê', () => {
  expect(tierFor(29)).toBe('none')
  expect(tierFor(30)).toBe('basic')
  expect(tierFor(100)).toBe('advanced')
  expect(tierFor(250)).toBe('master')
})

test('especialidade sem hábitos aparece com 0', () => {
  expect(computeSpecialist({ specialties, habits: [], entries: [], leaves: [] }, TODAY))
    .toEqual([{ specialtyId: 's', points: 0, tier: 'none', nextAt: 30 }])
})
