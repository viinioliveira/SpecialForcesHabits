import { z } from 'zod'
import { db } from './db'
import { setMeta } from './repo'

export class InvalidBackupError extends Error {
  constructor() {
    super('Arquivo de backup inválido. Nada foi alterado.')
    this.name = 'InvalidBackupError'
  }
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const BackupSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  data: z.object({
    specialties: z.array(z.object({ id: z.string(), name: z.string(), icon: z.string() })),
    habits: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        specialtyId: z.string(),
        kind: z.enum(['quantity', 'yesno']),
        unit: z.string().optional(),
        weekdays: z.array(z.number().int().min(0).max(6)),
        goals: z.array(z.object({ validFrom: isoDate, value: z.number() })).min(1),
        streakGoals: z.array(z.object({ validFrom: isoDate, value: z.number().min(0) })).optional(),
        createdAt: isoDate,
        archivedAt: isoDate.optional(),
      }),
    ),
    entries: z.array(z.object({ habitId: z.string(), date: isoDate, value: z.number() })),
    leaves: z.array(z.object({ date: isoDate })),
    /** Itens do mascote (opcional: backups antigos não têm). */
    loadout: z
      .object({
        owned: z.array(z.string()),
        equipped: z.partialRecord(z.enum(['helmet', 'vest', 'camo', 'boots', 'gloves', 'backpack']), z.string()),
      })
      .optional(),
  }),
})

export async function exportBackup(): Promise<string> {
  const [specialties, habits, entries, leaves, loadoutRow] = await Promise.all([
    db.specialties.toArray(),
    db.habits.toArray(),
    db.entries.toArray(),
    db.leaves.toArray(),
    db.meta.get('loadout'),
  ])
  const exportedAt = new Date().toISOString()
  const loadout = loadoutRow?.value
  const json = JSON.stringify({
    schemaVersion: 1,
    exportedAt,
    data: { specialties, habits, entries, leaves, ...(loadout ? { loadout } : {}) },
  })
  await setMeta('lastBackup', exportedAt)
  return json
}

/** Valida tudo antes de tocar no banco; a troca acontece numa única transação. */
export async function importBackup(json: string): Promise<void> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new InvalidBackupError()
  }
  const result = BackupSchema.safeParse(parsed)
  if (!result.success) throw new InvalidBackupError()
  const { specialties, habits, entries, leaves, loadout } = result.data.data
  await db.transaction('rw', [db.specialties, db.habits, db.entries, db.leaves, db.meta], async () => {
    await Promise.all([db.specialties.clear(), db.habits.clear(), db.entries.clear(), db.leaves.clear()])
    if (loadout) await db.meta.put({ key: 'loadout', value: loadout })
    else await db.meta.delete('loadout')
    await db.specialties.bulkAdd(specialties)
    await db.habits.bulkAdd(habits)
    await db.entries.bulkAdd(entries)
    await db.leaves.bulkAdd(leaves)
  })
}
