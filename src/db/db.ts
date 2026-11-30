import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Entry, Habit, Leave, Specialty } from '../domain/types'

export type MetaKey = 'lastBackup' | 'lastSeenLevel' | 'loadout'
export interface MetaRow {
  key: MetaKey
  value: unknown
}

export const db = new Dexie('sf-habits') as Dexie & {
  specialties: EntityTable<Specialty, 'id'>
  habits: EntityTable<Habit, 'id'>
  entries: Table<Entry, [string, string]>
  leaves: EntityTable<Leave, 'date'>
  meta: EntityTable<MetaRow, 'key'>
}

db.version(1).stores({
  specialties: 'id',
  habits: 'id',
  entries: '[habitId+date], date',
  leaves: 'date',
  meta: 'key',
})

export const DEFAULT_SPECIALTIES: Specialty[] = [
  { id: 'atividade-fisica', name: 'Atividade Física', icon: '🏃' },
  { id: 'leitura', name: 'Leitura', icon: '📖' },
  { id: 'alimentacao', name: 'Alimentação', icon: '🥗' },
  { id: 'sono', name: 'Sono', icon: '🌙' },
  { id: 'hidratacao', name: 'Hidratação', icon: '💧' },
  { id: 'mente', name: 'Mente', icon: '🧠' },
]

export async function seedIfEmpty(): Promise<void> {
  await db.transaction('rw', db.specialties, async () => {
    if ((await db.specialties.count()) === 0) await db.specialties.bulkAdd(DEFAULT_SPECIALTIES)
  })
}

export async function clearAll(): Promise<void> {
  await db.transaction('rw', [db.specialties, db.habits, db.entries, db.leaves, db.meta], async () => {
    await Promise.all([
      db.specialties.clear(),
      db.habits.clear(),
      db.entries.clear(),
      db.leaves.clear(),
      db.meta.clear(),
    ])
  })
}
