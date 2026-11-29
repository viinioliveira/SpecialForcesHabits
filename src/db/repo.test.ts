import { beforeEach, expect, test } from 'vitest'
import { addDays } from '../domain/dates'
import { clearAll, db } from './db'
import { addLeave, archiveHabit, createHabit, EditWindowError, LeaveLimitError, setEntry, setGoal } from './repo'

const exerciseInput = {
  name: 'Exercício', specialtyId: 'fis', kind: 'quantity' as const, unit: 'min',
  weekdays: [0, 1, 2, 3, 4, 5, 6], goal: 30,
}

beforeEach(() => clearAll())

test('registro fora da janela é rejeitado', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await expect(setEntry(id, '2026-11-26', 30, '2026-11-29')).rejects.toBeInstanceOf(EditWindowError)
  await setEntry(id, '2026-11-27', 30, '2026-11-29')
  expect(await db.entries.get([id, '2026-11-27'])).toMatchObject({ value: 30 })
})

test('quantidade zero apaga o registro', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await setEntry(id, '2026-11-29', 10, '2026-11-29')
  await setEntry(id, '2026-11-29', 0, '2026-11-29')
  expect(await db.entries.get([id, '2026-11-29'])).toBeUndefined()
})

test('21ª licença no ano é rejeitada', async () => {
  for (let i = 0; i < 20; i++) await addLeave(addDays('2026-12-01', i), '2026-11-29')
  await expect(addLeave('2026-12-25', '2026-11-29')).rejects.toBeInstanceOf(LeaveLimitError)
  await addLeave('2026-12-01', '2026-11-29') // repetir uma existente não conta de novo
})

test('licença em dia fechado é rejeitada', async () => {
  await expect(addLeave('2026-11-20', '2026-11-29')).rejects.toBeInstanceOf(EditWindowError)
})

test('setGoal cria nova vigência e substitui no mesmo dia', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await setGoal(id, 45, '2026-11-29')
  await setGoal(id, 50, '2026-11-29')
  expect((await db.habits.get(id))!.goals).toEqual([
    { validFrom: '2026-11-01', value: 30 }, { validFrom: '2026-11-29', value: 50 }])
})

test('arquivar marca a data', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await archiveHabit(id, '2026-11-29')
  expect((await db.habits.get(id))!.archivedAt).toBe('2026-11-29')
})
