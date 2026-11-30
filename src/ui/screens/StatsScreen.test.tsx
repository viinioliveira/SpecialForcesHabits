import { render, screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { clearAll, db, seedIfEmpty } from '../../db/db'
import { createHabit } from '../../db/repo'
import { addDays, todayISO } from '../../domain/dates'
import { StatsScreen } from './StatsScreen'

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
})

test('sem hábitos mostra convite', async () => {
  render(<StatsScreen />)
  expect(await screen.findByText(/Cadastre hábitos/)).toBeInTheDocument()
})

test('mostra ofensiva do hábito e progresso da meta', async () => {
  const today = todayISO()
  const start = addDays(today, -4)
  const id = await createHabit(
    { name: 'Leitura', specialtyId: 'leitura', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6], goal: 1, streakGoal: 7 },
    start,
  )
  await db.habits.update(id, { streakGoals: [{ validFrom: start, value: 7 }] })
  for (let i = 0; i < 5; i++) await db.entries.put({ habitId: id, date: addDays(start, i), value: 1 })
  render(<StatsScreen />)
  expect(await screen.findByLabelText('Ofensiva de Leitura: 5')).toBeInTheDocument()
  expect(screen.getByText(/5\/7 dias · faltam 2/)).toBeInTheDocument()
  expect(screen.getByText('Missão de hoje garantida.')).toBeInTheDocument()
  expect(screen.getByText('Missão bônus de hoje')).toBeInTheDocument()
})
