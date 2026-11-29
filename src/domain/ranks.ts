export type RankGroup =
  | 'recruit' | 'pfc' | 'lcpl' | 'cpl' | 'sgt' | 'ssgt' | 'gysgt' | 'msgt' | '1stsgt' | 'mgysgt' | 'sgtmaj'
  | '2ndlt' | 'capt' | 'maj' | 'ltcol' | 'col'

export interface RankInfo {
  level: number
  name: string
  short: string
  group: RankGroup
  sub: 0 | 1 | 2 | 3
  serviceStars: number
}

export const COLONEL_LEVEL = 45
export const MAX_LEVEL = 145

/** Grupos de praças com 4 níveis cada (base + I, II, III), níveis 1–40. */
const ENLISTED: { group: RankGroup; name: string; short: string }[] = [
  { group: 'pfc', name: 'Private First Class', short: 'PFC' },
  { group: 'lcpl', name: 'Lance Corporal', short: 'LCpl' },
  { group: 'cpl', name: 'Corporal', short: 'Cpl' },
  { group: 'sgt', name: 'Sergeant', short: 'Sgt' },
  { group: 'ssgt', name: 'Staff Sergeant', short: 'SSgt' },
  { group: 'gysgt', name: 'Gunnery Sergeant', short: 'GySgt' },
  { group: 'msgt', name: 'Master Sergeant', short: 'MSgt' },
  { group: '1stsgt', name: 'First Sergeant', short: '1stSgt' },
  { group: 'mgysgt', name: 'Master Gunnery Sergeant', short: 'MGySgt' },
  { group: 'sgtmaj', name: 'Sergeant Major', short: 'SgtMaj' },
]

/** Oficiais, níveis 41–45. */
const OFFICERS: { group: RankGroup; name: string; short: string }[] = [
  { group: '2ndlt', name: 'Second Lieutenant', short: '2ndLt' },
  { group: 'capt', name: 'Captain', short: 'Capt' },
  { group: 'maj', name: 'Major', short: 'Maj' },
  { group: 'ltcol', name: 'Lieutenant Colonel', short: 'LtCol' },
  { group: 'col', name: 'Colonel', short: 'Col' },
]

const ROMAN = ['', ' I', ' II', ' III'] as const

export function minPointsForLevel(level: number): number {
  if (level <= COLONEL_LEVEL) return 3 * level * level + 40 * level
  return minPointsForLevel(COLONEL_LEVEL) + 500 * (level - COLONEL_LEVEL)
}

export function levelForPoints(points: number): number {
  let level = 0
  while (level < MAX_LEVEL && points >= minPointsForLevel(level + 1)) level++
  return level
}

export function rankInfo(level: number): RankInfo {
  const l = Math.max(0, Math.min(MAX_LEVEL, Math.floor(level)))
  if (l === 0) return { level: 0, name: 'Recruit', short: 'Rct', group: 'recruit', sub: 0, serviceStars: 0 }
  if (l <= 40) {
    const g = ENLISTED[Math.floor((l - 1) / 4)]
    const sub = ((l - 1) % 4) as 0 | 1 | 2 | 3
    return { level: l, name: g.name + ROMAN[sub], short: g.short + ROMAN[sub], group: g.group, sub, serviceStars: 0 }
  }
  if (l <= COLONEL_LEVEL) {
    const o = OFFICERS[l - 41]
    return { level: l, name: o.name, short: o.short, group: o.group, sub: 0, serviceStars: 0 }
  }
  const stars = l - COLONEL_LEVEL
  return { level: l, name: `Colonel ★${stars}`, short: `Col ★${stars}`, group: 'col', sub: 0, serviceStars: stars }
}
