import { expect, test } from 'vitest'
import { computeCareer } from './career'
import { eachDay } from './dates'
import { levelForPoints } from './ranks'
import type { AppData, Habit } from './types'

const yesno = (id: string, createdAt: string): Habit => ({
  id, name: id, specialtyId: 's', kind: 'yesno', weekdays: [0, 1, 2, 3, 4, 5, 6],
  goals: [{ validFrom: createdAt, value: 1 }], createdAt,
})

function buildData(habitCount: number, createdAt: string, yesDays: string[]): AppData {
  const habits = Array.from({ length: habitCount }, (_, i) => yesno(`h${i}`, createdAt))
  return {
    specialties: [],
    habits,
    entries: habits.flatMap((h) => yesDays.map((date) => ({ habitId: h.id, date, value: 1 }))),
    leaves: [],
  }
}

test('soma de semanas perfeitas com bônus', () => {
  const data = buildData(1, '2026-11-16', eachDay('2026-11-16', '2026-11-22'))
  // 7×(2+3) + 10 = 45; semana seguinte só tem dias abertos
  expect(computeCareer(data, '2026-11-25').points).toBe(45)
})

test('pontos nunca ficam negativos', () => {
  expect(computeCareer(buildData(3, '2026-11-02', []), '2026-11-29').points).toBe(0)
})

// 12 hábitos: semana perfeita = 7×(24+3)+10 = 199. Duas semanas → 398 (nível 6).
// Semana de falhas: −168 → 230, que pelos pontos seria nível 4.
const fallData = buildData(12, '2026-11-02', eachDay('2026-11-02', '2026-11-15'))

test('rebaixamento de no máximo 1 nível por semana', () => {
  const c = computeCareer(fallData, '2026-11-25')
  expect(c.points).toBe(230)
  expect(levelForPoints(c.points)).toBe(4)
  expect(c.weeks.find((w) => w.start === '2026-11-09')!.levelAtEnd).toBe(6)
  expect(c.weeks.find((w) => w.start === '2026-11-16')!.levelAtEnd).toBe(5)
  expect(c.level).toBe(5)
})

test('semana não fechada não rebaixa', () => {
  expect(computeCareer(fallData, '2026-11-23').level).toBe(6)
})

test('sem hábitos não há carreira', () => {
  expect(computeCareer({ specialties: [], habits: [], entries: [], leaves: [] }, '2026-11-29'))
    .toEqual({ points: 0, level: 0, weeks: [] })
})

test('semana incompleta (início no meio da semana) não ganha bônus de semana perfeita', () => {
  // começa no domingo 29/11: só 1 dia perfeito → 2+3 = 5, sem +10
  const data = buildData(1, '2026-11-29', ['2026-11-29'])
  expect(computeCareer(data, '2026-11-29').points).toBe(5)
})
