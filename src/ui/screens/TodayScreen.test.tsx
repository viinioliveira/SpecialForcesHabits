import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { clearAll, seedIfEmpty } from '../../db/db'
import { createHabit } from '../../db/repo'
import { todayISO } from '../../domain/dates'
import { TodayScreen } from './TodayScreen'

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
})

test('tocar +5 registra minutos do dia', async () => {
  await createHabit(
    { name: 'Exercício', specialtyId: 'atividade-fisica', kind: 'quantity', unit: 'min', weekdays: ALL_DAYS, goal: 30 },
    todayISO(),
  )
  render(<TodayScreen />)
  await userEvent.click(await screen.findByRole('button', { name: '+5 Exercício' }))
  expect(await screen.findByText('5/30 min')).toBeInTheDocument()
})

test('litros usam passos fracionados', async () => {
  await createHabit(
    { name: 'Água', specialtyId: 'hidratacao', kind: 'quantity', unit: 'L', weekdays: ALL_DAYS, goal: 2 },
    todayISO(),
  )
  render(<TodayScreen />)
  await userEvent.click(await screen.findByRole('button', { name: '+0,25 Água' }))
  await userEvent.click(screen.getByRole('button', { name: '+0,5 Água' }))
  expect(await screen.findByText('0,75/2 L')).toBeInTheDocument()
})

test('Sim marca hábito cumprido', async () => {
  await createHabit(
    { name: 'Comi bem hoje', specialtyId: 'alimentacao', kind: 'yesno', weekdays: ALL_DAYS, goal: 1 },
    todayISO(),
  )
  render(<TodayScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Sim Comi bem hoje' }))
  expect(await screen.findByLabelText('Comi bem hoje cumprido')).toBeInTheDocument()
})

test('sem hábitos mostra estado vazio', async () => {
  render(<TodayScreen />)
  expect(await screen.findByText('Nenhum hábito ativo neste dia')).toBeInTheDocument()
})
