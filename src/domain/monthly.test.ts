import { expect, test } from 'vitest'
import { habitMonthCounts, monthDays, shiftMonth } from './monthly'
import { indexEntries } from './scoring'
import type { AppData, Habit } from './types'

const habit: Habit = {
  id: 'h', name: 'Ler', specialtyId: 's', kind: 'quantity', unit: 'pág', weekdays: [1, 2, 3, 4, 5],
  goals: [{ validFrom: '2026-10-01', value: 10 }], createdAt: '2026-10-01',
}
const data: AppData = {
  specialties: [], habits: [habit], leaves: [{ date: '2026-11-06' }],
  entries: [
    { habitId: 'h', date: '2026-11-02', value: 10 }, // fez
    { habitId: 'h', date: '2026-11-03', value: 6 }, // parcial
    { habitId: 'h', date: '2026-11-04', value: 2 }, // não fez
    { habitId: 'h', date: '2026-11-30', value: 5 }, // parcial ainda aberto → pendente
  ],
}

test('navegação e dias do mês', () => {
  expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01')
  expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01')
  expect(monthDays('2026-02-01')).toHaveLength(28)
})

test('conta feitos, parciais, não feitos e pendentes no mês', () => {
  const c = habitMonthCounts(habit, '2026-11-01', '2026-12-01', indexEntries(data), new Set(['2026-11-06']))
  // 21 dias úteis em nov/2026, menos 1 de licença = 20 programados
  expect(c).toEqual({ done: 1, partial: 1, missed: 17, pending: 1, scheduled: 20 })
})

test('mês futuro não tem dias avaliados', () => {
  const c = habitMonthCounts(habit, '2027-01-01', '2026-12-01', indexEntries(data), new Set())
  expect(c.scheduled).toBe(0)
})
