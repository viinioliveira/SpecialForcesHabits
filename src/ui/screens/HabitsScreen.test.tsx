import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { clearAll, db, seedIfEmpty } from '../../db/db'
import { HabitsScreen } from './HabitsScreen'

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
})

test('cria hábito de quantidade', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Leitura')
  await userEvent.selectOptions(screen.getByLabelText('Especialidade'), 'Leitura')
  await userEvent.selectOptions(screen.getByLabelText('Medida'), 'páginas')
  await userEvent.type(screen.getByLabelText('Meta diária'), '10')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('10 páginas/dia')).toBeInTheDocument()
})

test('meta decimal em litros', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Água')
  await userEvent.selectOptions(screen.getByLabelText('Medida'), 'L')
  await userEvent.type(screen.getByLabelText('Meta diária'), '2,5')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('2,5 L/dia')).toBeInTheDocument()
  expect((await db.habits.toArray())[0]).toMatchObject({ unit: 'L', goals: [{ value: 2.5 }] })
})

test('medida personalizada', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Flexões')
  await userEvent.selectOptions(screen.getByLabelText('Medida'), 'Outra…')
  await userEvent.type(screen.getByLabelText('Unidade personalizada'), 'flexões')
  await userEvent.type(screen.getByLabelText('Meta diária'), '50')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('50 flexões/dia')).toBeInTheDocument()
})

test('meta inválida não salva', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Exercício')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Informe uma meta maior que zero')).toBeInTheDocument()
  expect(await db.habits.count()).toBe(0)
})

test('cria hábito sim/não sem meta numérica', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Comi bem hoje')
  await userEvent.click(screen.getByRole('radio', { name: 'Sim/Não' }))
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Comi bem hoje')).toBeInTheDocument()
  expect((await db.habits.toArray())[0]).toMatchObject({ kind: 'yesno', goals: [{ value: 1 }] })
})

test('define meta de ofensiva pelo atalho', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Meditar')
  await userEvent.click(screen.getByRole('radio', { name: 'Sim/Não' }))
  await userEvent.click(screen.getByRole('button', { name: '30' }))
  expect(screen.getByText(/A cada 30 dias seguidos/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText(/meta 30 dias/)).toBeInTheDocument()
  expect((await db.habits.toArray())[0].streakGoals).toEqual([{ validFrom: expect.any(String), value: 30 }])
})

test('meta de ofensiva curta demais não salva', async () => {
  render(<HabitsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Meditar')
  await userEvent.click(screen.getByRole('radio', { name: 'Sim/Não' }))
  await userEvent.type(screen.getByLabelText('Meta de ofensiva (dias seguidos)'), '2')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText(/Meta de ofensiva: deixe vazio/)).toBeInTheDocument()
  expect(await db.habits.count()).toBe(0)
})
