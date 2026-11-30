import { beforeEach, expect, test } from 'vitest'
import { clearAll, db, seedIfEmpty } from './db'
import { exportBackup, importBackup, InvalidBackupError } from './backup'
import { createHabit, setEntry } from './repo'

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
  const id = await createHabit(
    { name: 'Leitura', specialtyId: 'leitura', kind: 'quantity', unit: 'páginas', weekdays: [1, 2, 3], goal: 10 },
    '2026-11-01',
  )
  await setEntry(id, '2026-11-29', 12, '2026-11-29')
  await setEntry(id, '2026-11-28', 8, '2026-11-29')
})

test('exportar e importar preserva os dados', async () => {
  const json = await exportBackup()
  expect(await db.meta.get('lastBackup')).toBeDefined()
  await db.entries.clear()
  await db.habits.clear()
  await importBackup(json)
  expect(await db.entries.count()).toBe(2)
  expect(await db.habits.count()).toBe(1)
  expect(await db.specialties.count()).toBe(6)
})

test('arquivo inválido não apaga nada', async () => {
  await expect(importBackup('{"schemaVersion":2}')).rejects.toBeInstanceOf(InvalidBackupError)
  await expect(importBackup('não é json')).rejects.toBeInstanceOf(InvalidBackupError)
  await expect(importBackup('{"schemaVersion":1,"data":{"habits":[{"id":1}]}}')).rejects.toBeInstanceOf(InvalidBackupError)
  expect(await db.habits.count()).toBe(1)
  expect(await db.entries.count()).toBe(2)
})

test('backup leva os itens do mascote junto', async () => {
  await db.meta.put({ key: 'loadout', value: { owned: ['helmet-steel'], equipped: { helmet: 'helmet-steel' } } })
  const json = await exportBackup()
  await db.meta.delete('loadout')
  await importBackup(json)
  expect((await db.meta.get('loadout'))?.value).toEqual({ owned: ['helmet-steel'], equipped: { helmet: 'helmet-steel' } })
})
