import { useLiveQuery } from 'dexie-react-hooks'
import type { AppData } from '../domain/types'
import { db } from './db'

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
