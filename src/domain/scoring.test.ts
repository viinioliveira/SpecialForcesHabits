import { expect, test } from 'vitest'
import { dayScore, goalOn, habitResult, isActiveOn } from './scoring'
import type { AppData, Habit } from './types'

const exercise: Habit = {
  id: 'ex', name: 'Exercício', specialtyId: 'fis', kind: 'quantity', unit: 'min',
  weekdays: [1, 2, 3, 4, 5], goals: [{ validFrom: '2026-11-01', value: 30 }], createdAt: '2026-11-01',
}
const ateWell: Habit = {
  id: 'food', name: 'Comi bem hoje', specialtyId: 'ali', kind: 'yesno',
  weekdays: [0, 1, 2, 3, 4, 5, 6], goals: [{ validFrom: '2026-11-01', value: 1 }], createdAt: '2026-11-01',
}
const data: AppData = {
  specialties: [],
  habits: [exercise, ateWell],
  entries: [
    { habitId: 'ex', date: '2026-11-02', value: 30 },
    { habitId: 'food', date: '2026-11-02', value: 1 },
  ],
  leaves: [],
}

test('meta cumprida, parcial e perdida', () => {
  expect(habitResult(exercise, '2026-11-02', 30).merit).toBe(2)
  expect(habitResult(exercise, '2026-11-02', 15).merit).toBe(0)
  expect(habitResult(exercise, '2026-11-02', 14).merit).toBe(-2)
  expect(habitResult(exercise, '2026-11-02', undefined).merit).toBe(-2)
  expect(habitResult(ateWell, '2026-11-02', 0).merit).toBe(-2)
  expect(habitResult(ateWell, '2026-11-02', 1).merit).toBe(2)
})
test('mudança de meta não afeta dias anteriores', () => {
  const h = { ...exercise, goals: [{ validFrom: '2026-11-01', value: 30 }, { validFrom: '2026-11-10', value: 60 }] }
  expect(goalOn(h, '2026-11-09')).toBe(30)
  expect(goalOn(h, '2026-11-10')).toBe(60)
})
test('dia perfeito ganha +3', () => {
  expect(dayScore(data, '2026-11-02', '2026-11-29')).toMatchObject({ merit: 7, perfect: true })
})
test('dia fechado sem registros é penalizado', () => {
  expect(dayScore(data, '2026-11-03', '2026-11-29')).toMatchObject({ merit: -4, perfect: false })
})
test('dia aberto não tem penalidade', () => {
  expect(dayScore(data, '2026-11-29', '2026-11-29').merit).toBe(0)
})
test('hábito não é avaliado antes de criado nem depois de arquivado', () => {
  expect(isActiveOn({ ...exercise, createdAt: '2026-11-04' }, '2026-11-03')).toBe(false)
  expect(isActiveOn({ ...exercise, archivedAt: '2026-11-04' }, '2026-11-04')).toBe(false)
  expect(isActiveOn(exercise, '2026-11-08')).toBe(false) // domingo
  expect(isActiveOn(exercise, '2026-11-03')).toBe(true)
})
test('licença zera o dia', () => {
  expect(dayScore({ ...data, leaves: [{ date: '2026-11-03' }] }, '2026-11-03', '2026-11-29'))
    .toMatchObject({ merit: 0, onLeave: true, perfect: false })
})
