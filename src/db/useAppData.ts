import { useLiveQuery } from 'dexie-react-hooks'
import type { AppData } from '../domain/types'
import { db } from './db'
import { EMPTY_LOADOUT, type Loadout } from '../domain/shop'

export function useAppData(): AppData | undefined {
  return useLiveQuery(async () => {
    const [specialties, habits, entries, leaves] = await Promise.all([
      db.specialties.toArray(),
      db.habits.toArray(),
      db.entries.toArray(),
      db.leaves.toArray(),
    ])
    return { specialties, habits, entries, leaves }
  }, [])
}

export function useLoadout(): Loadout | undefined {
  return useLiveQuery(async () => ((await db.meta.get('loadout'))?.value as Loadout | undefined) ?? EMPTY_LOADOUT, [])
}
