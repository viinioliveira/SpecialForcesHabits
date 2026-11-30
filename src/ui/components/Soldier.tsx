import { memo } from 'react'
import type { Slot } from '../../domain/shop'

/** Mascote 8 bits: grade 24×32, desenhada em camadas. Desenho original. */
export const SOLDIER_W = 24
export const SOLDIER_H = 32

type Px = Map<string, string>
type Gear = Record<Slot, string>

const SKIN = '#E0AC7E'
const SKIN_SHADE = '#C08A5E'
const DARK = '#1A1A1A'
const BELT = '#2A2A22'
const NV_GREEN = '#39FF14'

const set = (px: Px, x: number, y: number, c: string) => px.set(`${x},${y}`, c)
function rect(px: Px, x0: number, y0: number, w: number, h: number, c: string) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(px, x, y, c)
}

function hash(a: number, b: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + seed * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

interface Camo {
  base: string
  shade: string
  spots: string[]
  /** tamanho da mancha em pixels (1 = digital) */
  cell: number
  density: number
}

const CAMOS: Record<string, Camo> = {
  'camo-olive': { base: '#5B6B3A', shade: '#4A5830', spots: [], cell: 1, density: 0 },
  'camo-woodland': { base: '#5E6B3B', shade: '#4C5830', spots: ['#3B4A26', '#7A5B3A', '#1F2418'], cell: 2, density: 45 },
  'camo-desert': { base: '#C8B38A', shade: '#B39E76', spots: ['#A8895E', '#8A6E4A', '#E0D2B0'], cell: 2, density: 40 },
  'camo-urban': { base: '#8A8F96', shade: '#767B82', spots: ['#5E636A', '#B8BCC2', '#3E4248'], cell: 1, density: 45 },
  'camo-arctic': { base: '#E6ECEF', shade: '#CDD6DC', spots: ['#B4C1CA', '#9AA8B3', '#FFFFFF'], cell: 2, density: 35 },
  'camo-night': { base: '#1E2124', shade: '#16181A', spots: ['#2E3A2A', '#0E0F10', '#34393E'], cell: 1, density: 40 },
}

/** Regiões da farda (tronco, braços, pernas). */
function uniformCells(): [number, number][] {
  const out: [number, number][] = []
  for (let y = 13; y <= 20; y++) for (let x = 7; x <= 16; x++) out.push([x, y])
  for (let y = 13; y <= 20; y++)
    for (const x of [5, 6, 17, 18]) if (!(y === 13 && (x === 5 || x === 18))) out.push([x, y])
  for (let y = 22; y <= 27; y++) for (const x of [7, 8, 9, 10, 13, 14, 15, 16]) out.push([x, y])
  for (let y = 22; y <= 24; y++) for (const x of [11, 12]) out.push([x, y])
  return out
}
const UNIFORM = uniformCells()

function drawUniform(px: Px, camoId: string) {
  const camo = CAMOS[camoId] ?? CAMOS['camo-olive']
  const seed = camoId.length * 31 + camoId.charCodeAt(5)
  for (const [x, y] of UNIFORM) {
    const side = x === 5 || x === 18 || x === 7 || x === 16
    let c = side ? camo.shade : camo.base
    if (camo.spots.length > 0) {
      const h = hash(Math.floor(x / camo.cell), Math.floor(y / camo.cell), seed)
      if (h % 100 < camo.density) c = camo.spots[(h >>> 8) % camo.spots.length]
    }
    set(px, x, y, c)
  }
  // cinto e fivela
  rect(px, 7, 21, 10, 1, BELT)
  rect(px, 11, 21, 2, 1, '#B8A060')
}

function drawBody(px: Px) {
  rect(px, 8, 4, 8, 8, SKIN)
  for (const [x, y] of [[8, 4], [15, 4], [8, 11], [15, 11]]) px.delete(`${x},${y}`)
  rect(px, 15, 5, 1, 6, SKIN_SHADE)
  rect(px, 9, 11, 6, 1, SKIN_SHADE)
  rect(px, 10, 12, 4, 1, SKIN_SHADE) // pescoço
  set(px, 10, 8, DARK)
  set(px, 13, 8, DARK)
  rect(px, 9, 7, 2, 1, '#6B4A2E') // sobrancelhas
  rect(px, 13, 7, 2, 1, '#6B4A2E')
  rect(px, 11, 10, 2, 1, '#A0684A')
  rect(px, 5, 21, 2, 2, SKIN) // mãos
  rect(px, 17, 21, 2, 2, SKIN)
}

function drawBoots(px: Px, id: string) {
  const spec: Record<string, { upper: string; top: string; sole: string }> = {
    'boots-basic': { upper: '#1A1A1A', top: '#333333', sole: '#000000' },
    'boots-jungle': { upper: '#2A2A22', top: '#4E5A32', sole: '#111111' },
    'boots-tactical': { upper: '#A68A5E', top: '#8E7550', sole: '#3A2E20' },
    'boots-assault': { upper: '#22252A', top: '#3A3F44', sole: '#000000' },
  }
  const s = spec[id] ?? spec['boots-basic']
  for (const x0 of [6, 13]) {
    rect(px, x0 + 1, 28, 4, 1, s.top)
    rect(px, x0, 29, 5, 1, s.upper)
    rect(px, x0, 30, 5, 1, s.sole)
  }
  if (id === 'boots-assault') {
    rect(px, 8, 24, 2, 4, s.top)
    rect(px, 14, 24, 2, 4, s.top)
    set(px, 8, 24, '#5A6068')
    set(px, 14, 24, '#5A6068')
  }
}

function drawGloves(px: Px, id: string) {
  const spec: Record<string, [string, string]> = {
    'gloves-leather': ['#6B4A2E', '#5A3D25'],
    'gloves-tactical': ['#1E2124', '#4A4F55'],
    'gloves-assault': ['#2A2D30', '#5A6068'],
  }
  const s = spec[id]
  if (!s) return
  for (const x of [5, 17]) {
    rect(px, x, 21, 2, 2, s[0])
    rect(px, x, 21, 2, 1, s[1])
  }
  if (id === 'gloves-assault') {
    rect(px, 5, 18, 2, 3, '#3A3F44')
    rect(px, 17, 18, 2, 3, '#3A3F44')
  }
}

function drawPackBack(px: Px, id: string) {
  if (id === 'pack-none') return
  const c = { 'pack-field': '#5A4E35', 'pack-assault': '#2F3428', 'pack-radio': '#2F3428', 'pack-special': '#1C1E20' }[id] ?? '#5A4E35'
  if (id === 'pack-special') {
    rect(px, 5, 9, 14, 4, '#2A2D30')
    rect(px, 3, 12, 2, 10, c)
    rect(px, 19, 12, 2, 10, c)
    rect(px, 19, 0, 1, 9, '#111111')
    set(px, 19, 0, NV_GREEN)
    return
  }
  rect(px, 4, 14, 1, id === 'pack-assault' ? 6 : 7, c)
  rect(px, 19, 14, 1, id === 'pack-assault' ? 6 : 7, c)
  rect(px, 7, 12, 10, 1, c)
  if (id === 'pack-field') rect(px, 6, 11, 12, 1, '#7A6A48') // saco de dormir
  if (id === 'pack-radio') {
    rect(px, 18, 1, 1, 11, '#111111')
    set(px, 18, 0, '#D9534F')
  }
}

function drawPackStraps(px: Px, id: string) {
  if (id === 'pack-none') return
  const c = id === 'pack-field' ? '#3E3626' : '#1A1C18'
  rect(px, 8, 13, 1, 5, c)
  rect(px, 15, 13, 1, 5, c)
}

function drawVest(px: Px, id: string) {
  switch (id) {
    case 'vest-light':
      rect(px, 8, 14, 8, 7, '#6E6A45')
      rect(px, 8, 17, 2, 3, '#575335')
      rect(px, 14, 17, 2, 3, '#575335')
      break
    case 'vest-plate':
    case 'vest-radio': {
      const [base, pouch, lid] = id === 'vest-plate' ? ['#4B5233', '#3A4027', '#5D6640'] : ['#8A7350', '#6E5A3E', '#A08A64']
      rect(px, 7, 13, 10, 9, base)
      for (const x of [8, 11, 14]) {
        rect(px, x, 17, 2, 4, pouch)
        rect(px, x, 17, 2, 1, lid)
      }
      if (id === 'vest-radio') {
        rect(px, 8, 14, 2, 3, '#222222') // rádio
        rect(px, 7, 6, 1, 7, '#222222') // antena
        set(px, 7, 5, '#D9534F')
        rect(px, 14, 14, 2, 2, '#3E4A2A') // granada
        set(px, 15, 13, '#B8A060')
      }
      break
    }
    case 'vest-blackops':
      rect(px, 6, 13, 12, 9, '#1C1E20')
      rect(px, 8, 12, 8, 1, '#1C1E20')
      rect(px, 5, 13, 2, 2, '#1C1E20')
      rect(px, 17, 13, 2, 2, '#1C1E20')
      for (const x of [7, 10, 13]) rect(px, x, 17, 3, 4, '#2E3134')
      set(px, 15, 14, '#556B2F') // patch IR
      break
  }
}

function steel(px: Px, color: string, rim: string) {
  rect(px, 10, 1, 4, 1, color)
  rect(px, 8, 2, 8, 1, color)
  rect(px, 7, 3, 10, 3, color)
  rect(px, 6, 6, 12, 1, rim)
  rect(px, 9, 2, 2, 1, '#FFFFFF22')
}

function drawHelmet(px: Px, id: string) {
  switch (id) {
    case 'helmet-cap':
      rect(px, 9, 3, 6, 1, '#4E5A32')
      rect(px, 8, 4, 8, 2, '#4E5A32')
      rect(px, 7, 6, 10, 1, '#3A4426')
      break
    case 'helmet-steel':
      steel(px, '#55603A', '#454E2F')
      rect(px, 8, 7, 1, 4, BELT)
      rect(px, 15, 7, 1, 4, BELT)
      break
    case 'helmet-goggles':
      steel(px, '#6B6A48', '#55553A')
      rect(px, 7, 4, 10, 1, '#222222')
      rect(px, 9, 4, 2, 1, '#E0A33A')
      rect(px, 13, 4, 2, 1, '#E0A33A')
      break
    case 'helmet-comms':
      steel(px, '#8A7A55', '#6E6144')
      rect(px, 6, 7, 2, 3, '#2A2D30')
      rect(px, 16, 7, 2, 3, '#2A2D30')
      rect(px, 13, 10, 3, 1, '#444444')
      break
    case 'helmet-nvg':
      steel(px, '#3C4234', '#2E3328')
      rect(px, 11, 3, 2, 3, '#222222')
      rect(px, 9, 6, 6, 3, '#1F2326')
      set(px, 10, 7, NV_GREEN)
      set(px, 13, 7, NV_GREEN)
      break
    case 'helmet-quad':
      steel(px, '#1E2124', '#141618')
      rect(px, 5, 7, 2, 3, '#2A2D30')
      rect(px, 17, 7, 2, 3, '#2A2D30')
      rect(px, 11, 3, 2, 3, '#111111')
      rect(px, 7, 6, 10, 3, '#111315')
      for (const x of [8, 10, 13, 15]) set(px, x, 7, NV_GREEN)
      break
  }
}

/** Composição final: camadas na ordem de profundidade. */
function soldierPixels(gear: Gear): Px {
  const px: Px = new Map()
  drawPackBack(px, gear.backpack)
  drawBody(px)
  drawUniform(px, gear.camo)
  drawBoots(px, gear.boots)
  drawGloves(px, gear.gloves)
  drawPackStraps(px, gear.backpack)
  drawVest(px, gear.vest)
  drawHelmet(px, gear.helmet)
  outline(px)
  return px
}

/** Contorno claro de 1 pixel: mantém a silhueta legível no fundo escuro do app. */
const OUTLINE = '#353A42'
function outline(px: Px) {
  const filled = new Set(px.keys())
  for (const key of filled) {
    const [x, y] = key.split(',').map(Number)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx
      const ny = y + dy
      const k = `${nx},${ny}`
      if (nx < 0 || ny < 0 || nx >= SOLDIER_W || ny > 30 || filled.has(k)) continue
      if ((nx === 11 || nx === 12) && ny >= 25) continue // vão entre as pernas
      px.set(k, OUTLINE)
    }
  }
}

/** Junta pixels vizinhos da mesma cor em retângulos horizontais. */
function runs(px: Px): { x: number; y: number; w: number; c: string }[] {
  const out: { x: number; y: number; w: number; c: string }[] = []
  for (let y = 0; y < SOLDIER_H; y++) {
    let x = 0
    while (x < SOLDIER_W) {
      const c = px.get(`${x},${y}`)
      if (!c) { x++; continue }
      let w = 1
      while (x + w < SOLDIER_W && px.get(`${x + w},${y}`) === c) w++
      out.push({ x, y, w, c })
      x += w
    }
  }
  return out
}

export const Soldier = memo(function Soldier({
  gear,
  height = 128,
  idle = true,
  label = 'Mascote soldado',
}: {
  gear: Gear
  height?: number
  idle?: boolean
  label?: string
}) {
  const rects = runs(soldierPixels(gear))
  return (
    <svg
      viewBox={`0 0 ${SOLDIER_W} ${SOLDIER_H}`}
      width={(height * SOLDIER_W) / SOLDIER_H}
      height={height}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <rect x={5} y={31} width={14} height={1} fill="#000000" opacity={0.35} />
      <g className={idle ? 'sf-bob' : undefined}>
        {rects.map((r) => (
          <rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
        ))}
      </g>
    </svg>
  )
})
