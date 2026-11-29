import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { clearAll, db, seedIfEmpty } from '../../db/db'
import { addDays, todayISO } from '../../domain/dates'
import { SettingsScreen } from './SettingsScreen'

beforeEach(async () => {
  await clearAll()
  await seedIfEmpty()
})

test('importar arquivo inválido mostra erro e mantém dados', async () => {
  render(<SettingsScreen />)
  const file = new File(['{"x":1}'], 'b.json', { type: 'application/json' })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  await userEvent.upload(screen.getByLabelText('Importar backup'), file)
  expect(await screen.findByText('Arquivo de backup inválido. Nada foi alterado.')).toBeInTheDocument()
  expect(await db.specialties.count()).toBe(6)
})

test('licença acima do limite mostra mensagem', async () => {
  const today = todayISO()
  const year = today.slice(0, 4)
  // 20 licenças já gravadas no ano corrente, em datas que não são hoje
  const dates: string[] = []
  for (let d = `${year}-01-01`; dates.length < 20; d = addDays(d, 1)) if (d !== today) dates.push(d)
  await db.leaves.bulkAdd(dates.map((date) => ({ date })))
  render(<SettingsScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar licença' }))
  expect(await screen.findByText('Limite de 20 dias de licença por ano atingido.')).toBeInTheDocument()
})
