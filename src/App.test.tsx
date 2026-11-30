import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('renderiza a barra de navegação com as abas', () => {
  render(<App />)
  for (const label of ['Hoje', 'Evolução', 'Carreira', 'Brevês', 'Hábitos', 'Ajustes'])
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
})

test('tocar na patente abre a Carreira', async () => {
  const { default: userEvent } = await import('@testing-library/user-event')
  const { createHabit } = await import('./db/repo')
  const { todayISO } = await import('./domain/dates')
  await createHabit({ name: 'Ler', specialtyId: 'leitura', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6], goal: 1 }, todayISO())
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: /^Patente .*, ver carreira$/ }))
  expect(await screen.findByRole('heading', { name: 'Carreira' })).toBeInTheDocument()
})
