import { expect, test } from 'vitest'
import { addDays, eachDay, isClosed, isEditable, todayISO, weekday, weekStart } from './dates'

test('todayISO usa a data local, não UTC', () => {
  expect(todayISO(new Date(2026, 10, 29, 23, 30))).toBe('2026-11-29')
})
test('weekStart volta para segunda', () => {
  expect(weekStart('2026-11-29')).toBe('2026-11-23')
  expect(weekStart('2026-11-23')).toBe('2026-11-23')
})
test('janela de edição de 2 dias', () => {
  expect(isEditable('2026-11-27', '2026-11-29')).toBe(true)
  expect(isEditable('2026-11-26', '2026-11-29')).toBe(false)
  expect(isEditable('2026-11-30', '2026-11-29')).toBe(false)
  expect(isClosed('2026-11-26', '2026-11-29')).toBe(true)
  expect(isClosed('2026-11-27', '2026-11-29')).toBe(false)
})
test('addDays atravessa mês e ano', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})
test('weekday e eachDay', () => {
  expect(weekday('2026-11-29')).toBe(0)
  expect(eachDay('2026-11-28', '2026-11-30')).toEqual(['2026-11-28', '2026-11-29', '2026-11-30'])
})
