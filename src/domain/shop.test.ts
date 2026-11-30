import { expect, test } from 'vitest'
import {
  affordableCount, CATALOG, EMPTY_LOADOUT, equip, equippedItems, itemState, purchase, shopBalance, ShopError, SLOTS, spentPoints,
} from './shop'

test('cada slot tem um item gratuito de fábrica, nível 0, em primeiro', () => {
  for (const { id } of SLOTS) {
    const first = CATALOG.find((i) => i.slot === id)!
    expect(first).toMatchObject({ price: 0, minLevel: 0 })
  }
  expect(new Set(CATALOG.map((i) => i.id)).size).toBe(CATALOG.length)
})

test('sem compras, tudo de fábrica vem equipado', () => {
  const eq = equippedItems(EMPTY_LOADOUT)
  expect(eq.helmet.id).toBe('helmet-cap')
  expect(eq.camo.id).toBe('camo-olive')
})

test('compra desconta do saldo, equipa e não mexe nos pontos de carreira', () => {
  const l = purchase(EMPTY_LOADOUT, 'helmet-steel', 2, 100)
  expect(equippedItems(l).helmet.id).toBe('helmet-steel')
  expect(spentPoints(l)).toBe(60)
  expect(shopBalance(100, l)).toBe(40)
})

test('nível insuficiente, saldo insuficiente e item repetido são recusados', () => {
  expect(() => purchase(EMPTY_LOADOUT, 'helmet-nvg', 29, 5000)).toThrow(ShopError)
  expect(() => purchase(EMPTY_LOADOUT, 'helmet-steel', 2, 59)).toThrow('Pontos insuficientes.')
  const l = purchase(EMPTY_LOADOUT, 'helmet-steel', 2, 100)
  expect(() => purchase(l, 'helmet-steel', 2, 1000)).toThrow('Você já tem este item.')
})

test('saldo nunca fica negativo se a carreira perder pontos depois da compra', () => {
  const l = purchase(EMPTY_LOADOUT, 'helmet-steel', 2, 100)
  expect(shopBalance(30, l)).toBe(0)
})

test('só equipa o que possui; pode voltar ao item de fábrica', () => {
  expect(() => equip(EMPTY_LOADOUT, 'helmet-steel')).toThrow(ShopError)
  const l = equip(purchase(EMPTY_LOADOUT, 'helmet-steel', 2, 100), 'helmet-cap')
  expect(equippedItems(l).helmet.id).toBe('helmet-cap')
})

test('estados do item na loja', () => {
  const steel = CATALOG.find((i) => i.id === 'helmet-steel')!
  expect(itemState(steel, EMPTY_LOADOUT, 1, 1000)).toBe('locked')
  expect(itemState(steel, EMPTY_LOADOUT, 2, 10)).toBe('expensive')
  expect(itemState(steel, EMPTY_LOADOUT, 2, 60)).toBe('buyable')
  expect(affordableCount(EMPTY_LOADOUT, 2, 60)).toBe(1)
})
