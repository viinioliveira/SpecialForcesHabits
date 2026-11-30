export type ISODate = string

export interface Specialty {
  id: string
  name: string
  icon: string
}

export interface GoalVersion {
  validFrom: ISODate
  value: number
}

export type HabitKind = 'quantity' | 'yesno'

export interface Habit {
  id: string
  name: string
  specialtyId: string
  kind: HabitKind
  unit?: string
  /** 0 = domingo … 6 = sábado */
  weekdays: number[]
  goals: GoalVersion[]
  /** Meta de ofensiva (dias seguidos). value 0 = sem meta. Versionada como a meta diária. */
  streakGoals?: GoalVersion[]
  createdAt: ISODate
  archivedAt?: ISODate
}

/** yesno: 1 = Sim, 0 = Não */
export interface Entry {
  habitId: string
  date: ISODate
  value: number
}

export interface Leave {
  date: ISODate
}

export interface AppData {
  specialties: Specialty[]
  habits: Habit[]
  entries: Entry[]
  leaves: Leave[]
}
