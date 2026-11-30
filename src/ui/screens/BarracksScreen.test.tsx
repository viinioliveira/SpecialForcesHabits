import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { clearAll, db, seedIfEmpty } from '../../db/db'
import { createHabit, getLoadout } from '../../db/repo'
import { addDays, eachDay, todayISO } from '../../domain/dates'
import { BarracksScreen } from './BarracksScreen'

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
  // 30 dias perfeitos com 1 hábito → pontos e nível suficientes para o capacete de aço
  const start = addDays(todayISO(), -29)
  const id = await createHabit({ name: 'Ler', specialtyId: 'leitura', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6], goal: 1 }, start)
  await db.entries.bulkPut(eachDay(start, todayISO()).map((date) => ({ habitId: id, date, value: 1 })))
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

test('comprar item desconta o saldo e equipa', async () => {
  render(<BarracksScreen />)
  const saldo = await screen.findByLabelText(/^Saldo: \d+ pontos$/)
  const before = Number(saldo.getAttribute('aria-label')!.match(/\d+/)![0])
  await userEvent.click(screen.getByRole('button', { name: 'Comprar Capacete de aço' }))
  expect(await screen.findByLabelText(`Saldo: ${before - 60} pontos`)).toBeInTheDocument()
  expect((await getLoadout()).equipped.helmet).toBe('helmet-steel')
  expect(screen.getByText('Equipado')).toBeInTheDocument()
})

test('itens de nível alto aparecem bloqueados', async () => {
  render(<BarracksScreen />)
  expect(await screen.findByLabelText('Bloqueado até o nível 45')).toBeInTheDocument()
})
