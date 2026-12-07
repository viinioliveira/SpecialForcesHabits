import { expect, test } from 'vitest'
import { addAmount, findUnit, formatAmount, unitSteps } from './units'

test('passos por unidade, padrão para unidade livre', () => {
  expect(unitSteps('L')).toEqual([0.25, 0.5, 1])
  expect(unitSteps('Páginas')).toEqual([1, 5, 10])
  expect(unitSteps('flexões')).toEqual([1, 5, 10])
  expect(unitSteps(undefined)).toEqual([1, 5, 10])
  expect(findUnit(' kg ')?.id).toBe('kg')
})

test('soma sem erro de ponto flutuante e nunca negativa', () => {
  expect(addAmount(0.1, 0.2)).toBe(0.3)
  expect(addAmount(0.25, -0.5)).toBe(0)
  expect(formatAmount(1.5)).toBe('1,5')
})
