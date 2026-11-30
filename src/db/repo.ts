import { isClosed, isEditable } from '../domain/dates'
import type { Habit, ISODate, Specialty } from '../domain/types'
import { db, type MetaKey } from './db'
import { EMPTY_LOADOUT, equip, purchase, type Loadout } from '../domain/shop'

export const MAX_LEAVES_PER_YEAR = 20

export class EditWindowError extends Error {
  constructor() {
    super('Só é possível alterar hoje, ontem e anteontem.')
    this.name = 'EditWindowError'
  }
}

export class LeaveLimitError extends Error {
  constructor() {
    super(`Limite de ${MAX_LEAVES_PER_YEAR} dias de licença por ano atingido.`)
    this.name = 'LeaveLimitError'
  }
}

export type NewHabit = Omit<Habit, 'id' | 'goals' | 'streakGoals' | 'createdAt' | 'archivedAt'> & {
  goal: number
  streakGoal?: number
}

export async function saveSpecialty(s: Specialty): Promise<void> {
  await db.specialties.put(s)
}

export async function createHabit(input: NewHabit, today: ISODate): Promise<string> {
  const { goal, streakGoal, ...rest } = input
  const id = crypto.randomUUID()
  await db.habits.add({
    ...rest,
    id,
    goals: [{ validFrom: today, value: goal }],
    ...(streakGoal ? { streakGoals: [{ validFrom: today, value: Math.floor(streakGoal) }] } : {}),
    createdAt: today,
  })
  return id
}

export async function updateHabit(
  id: string,
  patch: Partial<Pick<Habit, 'name' | 'specialtyId' | 'unit' | 'weekdays'>>,
): Promise<void> {
  await db.habits.update(id, patch)
}

/** Nova meta vale de hoje em diante; no mesmo dia substitui a versão. */
export async function setGoal(id: string, value: number, today: ISODate): Promise<void> {
  await db.transaction('rw', db.habits, async () => {
    const h = await db.habits.get(id)
    if (!h) return
    const goals = h.goals.filter((g) => g.validFrom !== today)
    goals.push({ validFrom: today, value })
    goals.sort((a, b) => a.validFrom.localeCompare(b.validFrom))
    await db.habits.update(id, { goals })
  })
}

/** Meta de ofensiva (dias seguidos); 0 remove. Vale de hoje em diante, como a meta diária. */
export async function setStreakGoal(id: string, value: number, today: ISODate): Promise<void> {
  await db.transaction('rw', db.habits, async () => {
    const h = await db.habits.get(id)
    if (!h) return
    const goals = (h.streakGoals ?? []).filter((g) => g.validFrom !== today)
    goals.push({ validFrom: today, value: Math.max(0, Math.floor(value)) })
    goals.sort((a, b) => a.validFrom.localeCompare(b.validFrom))
    await db.habits.update(id, { streakGoals: goals })
  })
}

export async function archiveHabit(id: string, today: ISODate): Promise<void> {
  await db.habits.update(id, { archivedAt: today })
}

export async function setEntry(habitId: string, date: ISODate, value: number, today: ISODate): Promise<void> {
  if (!isEditable(date, today)) throw new EditWindowError()
  const habit = await db.habits.get(habitId)
  if (habit?.kind === 'quantity' && value <= 0) {
    await db.entries.delete([habitId, date])
    return
  }
  await db.entries.put({ habitId, date, value })
}

export async function clearEntry(habitId: string, date: ISODate, today: ISODate): Promise<void> {
  if (!isEditable(date, today)) throw new EditWindowError()
  await db.entries.delete([habitId, date])
}

export async function leavesInYear(year: string): Promise<number> {
  return db.leaves.where('date').between(`${year}-01-01`, `${year}-12-31`, true, true).count()
}

export async function addLeave(date: ISODate, today: ISODate): Promise<void> {
  if (isClosed(date, today)) throw new EditWindowError()
  await db.transaction('rw', db.leaves, async () => {
    if (await db.leaves.get(date)) return
    if ((await leavesInYear(date.slice(0, 4))) >= MAX_LEAVES_PER_YEAR) throw new LeaveLimitError()
    await db.leaves.add({ date })
  })
}

export async function removeLeave(date: ISODate, today: ISODate): Promise<void> {
  if (isClosed(date, today)) throw new EditWindowError()
  await db.leaves.delete(date)
}

export async function getMeta<T>(key: MetaKey): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}

export async function setMeta(key: MetaKey, value: unknown): Promise<void> {
  await db.meta.put({ key, value })
}

export async function getLoadout(): Promise<Loadout> {
  return (await getMeta<Loadout>('loadout')) ?? EMPTY_LOADOUT
}

/** Compra e equipa. Validação (nível, saldo, já possui) fica no domínio. */
export async function buyItem(id: string, level: number, careerPoints: number): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await setMeta('loadout', purchase(await getLoadout(), id, level, careerPoints))
  })
}

export async function equipItem(id: string): Promise<void> {
  await db.transaction('rw', db.meta, async () => {
    await setMeta('loadout', equip(await getLoadout(), id))
  })
}
