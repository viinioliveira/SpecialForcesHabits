import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { clearAll } from '../db/db'
import { getMeta, setMeta } from '../db/repo'
import { PromotionOverlay } from './PromotionOverlay'

beforeEach(() => clearAll())

test('mostra promoção quando o nível sobe', async () => {
  await setMeta('lastSeenLevel', 0)
  render(<PromotionOverlay level={1} />)
  expect(await screen.findByText('PROMOTED')).toBeInTheDocument()
  expect(screen.getByText('Private First Class')).toBeInTheDocument()
})

test('mostra rebaixamento quando o nível cai', async () => {
  await setMeta('lastSeenLevel', 5)
  render(<PromotionOverlay level={4} />)
  expect(await screen.findByText('DEMOTED')).toBeInTheDocument()
})

test('primeira abertura não mostra nada', async () => {
  render(<PromotionOverlay level={3} />)
  await waitFor(async () => expect(await getMeta('lastSeenLevel')).toBe(3))
  expect(screen.queryByText('PROMOTED')).not.toBeInTheDocument()
})
