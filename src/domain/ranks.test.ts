import { expect, test } from 'vitest'
import { levelForPoints, minPointsForLevel, rankInfo } from './ranks'

test('pontos mínimos seguem a fórmula', () => {
  expect(minPointsForLevel(0)).toBe(0)
  expect(minPointsForLevel(1)).toBe(43)
  expect(minPointsForLevel(5)).toBe(275)
  expect(minPointsForLevel(13)).toBe(1027)
  expect(minPointsForLevel(45)).toBe(7875)
  expect(minPointsForLevel(46)).toBe(8375)
})
test('levelForPoints', () => {
  expect(levelForPoints(42)).toBe(0)
  expect(levelForPoints(43)).toBe(1)
  expect(levelForPoints(1_000_000)).toBe(145)
})
test('nomes', () => {
  expect(rankInfo(0).name).toBe('Recruit')
  expect(rankInfo(2).name).toBe('Private First Class I')
  expect(rankInfo(15).name).toBe('Sergeant II')
  expect(rankInfo(41).name).toBe('Second Lieutenant')
  expect(rankInfo(45).name).toBe('Colonel')
  expect(rankInfo(57)).toMatchObject({ name: 'Colonel ★12', serviceStars: 12, group: 'col' })
})
