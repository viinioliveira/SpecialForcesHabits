import { memo } from 'react'
import type { Slot } from '../../domain/shop'

/**
 * Mascote em pixel art, 48×64, desenho original.
 * Cada peça é uma máscara de pixels; o sombreamento (contorno, sombra, meio-tom, luz)
 * é calculado pela forma, com luz vindo do alto à esquerda. Assim todos os itens
 * seguem o mesmo estilo e se encaixam na mesma pose.
 */
export const SOLDIER_W = 48
export const SOLDIER_H = 64

type Gear = Record<Slot, string>
type Px = Map<number, string>
type Mask = Set<number>

const W = SOLDIER_W
const H = SOLDIER_H
const key = (x: number, y: number) => y * W + x
const mx = (x: number) => W - 1 - x

// ---------- cores ----------

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  const [r, g, b] =
    hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x]
  const m = l - c / 2
  const to = (v: number) => Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

/** [contorno, sombra, meio-tom, luz]: sombras puxam para o frio, luz para o quente. */
interface Material {
  outline: string
  shadow: string
  mid: string
  light: string
}
function mat(hex: string): Material {
  const [h, s, l] = hexToHsl(hex)
  return {
    outline: hslToHex(h + 12, Math.min(1, s + 0.1), Math.max(0.04, l * 0.32)),
    shadow: hslToHex(h + 8, Math.min(1, s + 0.05), Math.max(0.06, l - 0.11)),
    mid: hex,
    light: hslToHex(h - 6, Math.max(0, s - 0.04), Math.min(0.97, l + (l < 0.25 ? 0.15 : 0.1))),
  }
}

// ---------- formas ----------

function shape(test: (cx: number, cy: number) => boolean): Mask {
  const m: Mask = new Set()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test(x + 0.5, y + 0.5)) m.add(key(x, y))
  return m
}
const rect = (x: number, y: number, w: number, h: number) =>
  shape((cx, cy) => cx >= x && cx < x + w && cy >= y && cy < y + h)
const ellipse = (ex: number, ey: number, rx: number, ry: number) =>
  shape((cx, cy) => ((cx - ex) / rx) ** 2 + ((cy - ey) / ry) ** 2 <= 1)
function capsule(x1: number, y1: number, x2: number, y2: number, r: number): Mask {
  return shape((cx, cy) => {
    const dx = x2 - x1
    const dy = y2 - y1
    const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / (dx * dx + dy * dy || 1)))
    return (cx - x1 - t * dx) ** 2 + (cy - y1 - t * dy) ** 2 <= r * r
  })
}
function poly(pts: [number, number][]): Mask {
  return shape((cx, cy) => {
    let inside = false
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]
      const [xj, yj] = pts[j]
      if (yi > cy !== yj > cy && cx < ((xj - xi) * (cy - yi)) / (yj - yi) + xi) inside = !inside
    }
    return inside
  })
}
const union = (...ms: Mask[]): Mask => new Set(ms.flatMap((m) => [...m]))
const minus = (a: Mask, b: Mask): Mask => new Set([...a].filter((k) => !b.has(k)))
const clipY = (m: Mask, y0: number, y1: number): Mask => new Set([...m].filter((k) => k / W >= y0 && Math.floor(k / W) <= y1))
const mirror = (m: Mask): Mask => new Set([...m].map((k) => key(mx(k % W), Math.floor(k / W))))
const both = (m: Mask): Mask => union(m, mirror(m))

// ---------- pintura ----------

function hash(a: number, b: number, seed: number): number {
  let h = (a * 374761393 + b * 668265263 + seed * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

/**
 * Pinta a máscara com sombreamento pela forma: borda = contorno,
 * perto da direita/baixo = sombra, perto da esquerda/topo = luz.
 * `pick` permite trocar o material por pixel (camuflagem).
 */
function paint(px: Px, m: Mask, material: Material | ((x: number, y: number) => Material), outline = true) {
  const pick = typeof material === 'function' ? material : () => material
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && m.has(key(x, y))
  for (const k of m) {
    const x = k % W
    const y = Math.floor(k / W)
    const p = pick(x, y)
    const edge = !has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1)
    let c: string
    if (edge && outline) c = p.outline
    else if (!has(x + 2, y) || !has(x + 3, y) || !has(x, y + 2)) c = p.shadow
    else if (!has(x - 2, y) || !has(x, y - 2)) c = p.light
    else c = p.mid
    px.set(k, c)
  }
}
const fill = (px: Px, m: Mask, c: string) => m.forEach((k) => px.set(k, c))
const dot = (px: Px, x: number, y: number, c: string) => px.set(key(x, y), c)
const dots = (px: Px, pts: [number, number][], c: string) => pts.forEach(([x, y]) => dot(px, x, y, c))

// ---------- corpo base ----------

const SKIN = mat('#DFA57A')
const HAIR = mat('#3B2A1E')
const BELT = mat('#2E2C24')
const NV = '#5CFF3A'
const NV_GLOW = '#2D8C1E'

const M = {
  head: ellipse(23.5, 12.5, 5.8, 6.8),
  ears: both(ellipse(17.6, 13.5, 1, 1.6)),
  neck: rect(21, 18, 6, 4),
  torso: poly([[15, 21], [33, 21], [34, 25], [31.5, 39], [16.5, 39], [14, 25]]),
  arms: both(union(capsule(14.5, 23.5, 12, 31, 3.1), capsule(12, 31, 12.3, 38, 2.7))),
  hands: both(ellipse(12.3, 40.2, 2.3, 2.6)),
  wrists: both(rect(10, 37, 4, 2)),
  pelvis: rect(16.5, 40, 15, 5),
  legs: both(union(capsule(19.6, 43, 19, 51, 3.8), capsule(19, 51, 18.8, 57, 3.4))),
  boots: both(union(rect(15, 56, 8, 5), ellipse(18.6, 60, 5, 1.6))),
  sole: both(rect(14, 61, 10, 1)),
  kneePads: both(ellipse(19, 50.5, 3.2, 2.4)),
  pockets: both(rect(15, 45, 4, 5)),
}
const LEG_GAP = rect(22, 46, 4, 18)
const PANTS = union(M.pelvis, minus(M.legs, LEG_GAP))

// ---------- camuflagem ----------

interface Camo {
  base: string
  spots: string[]
  cell: number
  density: number
}
const CAMOS: Record<string, Camo> = {
  'camo-olive': { base: '#5E6E3C', spots: [], cell: 1, density: 0 },
  'camo-woodland': { base: '#667443', spots: ['#3C4B27', '#7B5C3B', '#262A1B'], cell: 3, density: 48 },
  'camo-desert': { base: '#C9B48B', spots: ['#A98A5F', '#8B6F4B', '#E2D4B2'], cell: 3, density: 42 },
  'camo-urban': { base: '#8C9198', spots: ['#5F646B', '#B9BDC3', '#41454B'], cell: 2, density: 46 },
  'camo-arctic': { base: '#E2E9EC', spots: ['#B7C3CB', '#9AA8B3', '#F7FAFB'], cell: 3, density: 36 },
  'camo-night': { base: '#26292C', spots: ['#33402E', '#17191B', '#3A3F44'], cell: 2, density: 40 },
}
function camoPicker(id: string): (x: number, y: number) => Material {
  const c = CAMOS[id] ?? CAMOS['camo-olive']
  const base = mat(c.base)
  const spots = c.spots.map(mat)
  const seed = id.length * 31 + id.charCodeAt(5)
  return (x, y) => {
    if (!spots.length) return base
    const h = hash(Math.floor(x / c.cell), Math.floor(y / c.cell), seed)
    return h % 100 < c.density ? { ...spots[(h >>> 8) % spots.length], outline: base.outline } : base
  }
}

// ---------- equipamentos ----------

function drawBackpackBack(px: Px, id: string) {
  if (id === 'pack-none') return
  const cor = { 'pack-field': '#6A5A3C', 'pack-assault': '#3A402F', 'pack-radio': '#3A402F', 'pack-special': '#2A2D31' }[id] ?? '#6A5A3C'
  const m = mat(cor)
  if (id === 'pack-special') {
    paint(px, union(rect(11, 12, 26, 12), both(rect(5, 22, 6, 17))), m)
    paint(px, rect(17, 7, 14, 6), mat('#4A5236')) // paraquedas
    paint(px, capsule(39.5, 21, 41, 2, 0.7), mat('#202020'))
    dot(px, 41, 1, NV)
    return
  }
  const big = id === 'pack-field'
  paint(px, union(rect(14, 18, 20, 5), both(rect(big ? 6 : 7, 24, big ? 5 : 4, big ? 14 : 10))), m)
  if (big) paint(px, capsule(12, 17.5, 35, 17.5, 2.3), mat('#8A7650')) // saco de dormir
  if (id === 'pack-radio') {
    paint(px, capsule(37.5, 21, 39, 1, 0.7), mat('#202020'))
    dot(px, 39, 0, '#E5484D')
  }
}

function drawStraps(px: Px, id: string) {
  if (id === 'pack-none') return
  const m = mat(id === 'pack-field' ? '#4A3E2A' : '#24271F')
  paint(px, both(rect(17.5, 21, 3, 11)), m)
}

function drawBoots(px: Px, id: string) {
  const spec: Record<string, string> = {
    'boots-basic': '#2A2A2C',
    'boots-jungle': '#2F3127',
    'boots-tactical': '#A8885A',
    'boots-assault': '#26292E',
  }
  paint(px, M.boots, mat(spec[id] ?? spec['boots-basic']))
  fill(px, M.sole, id === 'boots-tactical' ? '#3A2D1F' : '#0E0E10')
  if (id === 'boots-jungle') paint(px, both(rect(16, 56, 6, 2)), mat('#55633A')) // lona
  dots(px, [[19, 57], [19, 59], [mx(19), 57], [mx(19), 59]], '#6E6E6A') // cadarços
  if (id === 'boots-tactical' || id === 'boots-assault') {
    paint(px, M.kneePads, mat(id === 'boots-tactical' ? '#4E5A34' : '#33373C'))
  }
  if (id === 'boots-assault') paint(px, both(rect(17, 52, 4, 4)), mat('#3D4248'))
}

function drawGloves(px: Px, id: string) {
  const spec: Record<string, string> = {
    'gloves-leather': '#73502F',
    'gloves-tactical': '#2A2D31',
    'gloves-assault': '#30343A',
  }
  if (!spec[id]) return
  if (id === 'gloves-assault') paint(px, both(capsule(12, 34, 12.2, 37.5, 3)), mat('#454B52'))
  paint(px, union(M.hands, both(rect(9.5, 37, 5, 2))), mat(spec[id]))
  if (id !== 'gloves-leather') dots(px, [[11, 40], [13, 40], [mx(11), 40], [mx(13), 40]], '#6A7078') // nódulos
}

function drawVest(px: Px, id: string) {
  switch (id) {
    case 'vest-light': {
      paint(px, poly([[16.5, 24], [31.5, 24], [31, 37], [17, 37]]), mat('#716C46'))
      for (const x of [17, 27]) {
        paint(px, rect(x, 30, 4, 6), mat('#5B5737'))
        paint(px, rect(x, 29, 4, 2), mat('#827C52'))
      }
      break
    }
    case 'vest-plate':
    case 'vest-radio': {
      const [base, pouch] = id === 'vest-plate' ? ['#4E5636', '#3F4629'] : ['#8C7550', '#735E40']
      paint(px, union(poly([[15.5, 23], [32.5, 23], [33, 38], [15, 38]]), both(rect(16.5, 20, 4, 4))), mat(base))
      for (const x of [16.5, 21.5, 26.5]) {
        paint(px, rect(x, 30, 5, 8), mat(pouch))
        paint(px, rect(x, 30, 5, 2), mat(base))
      }
      if (id === 'vest-radio') {
        paint(px, rect(16.5, 24, 4, 6), mat('#2A2B2D'))
        paint(px, capsule(17, 24, 13.5, 2, 0.7), mat('#202020'))
        dot(px, 13, 1, '#E5484D')
        paint(px, ellipse(30, 26.5, 2.2, 2.5), mat('#44512E'))
        dot(px, 31, 23, '#C9B26A')
      } else {
        paint(px, rect(21, 25, 6, 3), mat('#353B25')) // velcro
      }
      break
    }
    case 'vest-blackops':
      paint(px, both(ellipse(13.5, 23.5, 3.8, 3)), mat('#2E3236'))
      paint(px, union(poly([[14.5, 21], [33.5, 21], [34, 39], [14, 39]]), rect(18, 18, 12, 4)), mat('#292C30'))
      for (const x of [15.5, 21.5, 27.5]) {
        paint(px, rect(x, 30, 5, 8), mat('#3A3E43'))
        paint(px, rect(x, 30, 5, 2), mat('#474C52'))
      }
      paint(px, rect(17, 24, 5, 3), mat('#3F4A35')) // patch IR
      dot(px, 30, 25, NV)
      break
  }
}

function helmetDome(px: Px, base: string) {
  paint(px, clipY(ellipse(23.5, 10.5, 8.4, 7.6), 0, 10), mat(base))
  paint(px, rect(15, 10, 18, 2), mat(base)) // aba
}

function drawHelmet(px: Px, id: string) {
  switch (id) {
    case 'helmet-cap':
      paint(px, clipY(ellipse(23.5, 10, 6.8, 5.2), 0, 9), mat('#55623A'))
      paint(px, rect(17, 9, 14, 2), mat('#414C2B'))
      break
    case 'helmet-steel':
      helmetDome(px, '#5A6640')
      paint(px, both(rect(17, 12, 1, 6)), mat('#2E2C24'))
      break
    case 'helmet-goggles':
      helmetDome(px, '#6E6C4A')
      paint(px, rect(16, 6, 16, 2), mat('#252525'))
      for (const x of [18, 25]) {
        paint(px, rect(x, 5, 5, 4), mat('#2A2A2A'))
        fill(px, rect(x + 1, 6, 3, 2), '#E0A33A')
        dot(px, x + 1, 6, '#FFD889')
      }
      break
    case 'helmet-comms':
      helmetDome(px, '#8E7D57')
      paint(px, both(ellipse(16.8, 14, 2.3, 3.2)), mat('#2D3034'))
      paint(px, capsule(30, 17, 26, 18, 0.8), mat('#3A3A3A'))
      paint(px, rect(24, 17, 3, 2), mat('#202020'))
      break
    case 'helmet-nvg':
    case 'helmet-quad': {
      const quad = id === 'helmet-quad'
      helmetDome(px, quad ? '#2A2D31' : '#434A39')
      if (quad) paint(px, both(ellipse(16.8, 14, 2.3, 3.2)), mat('#33373B'))
      paint(px, rect(21, 2, 6, 5), mat('#232427'))
      paint(px, rect(quad ? 16 : 18, 11, quad ? 16 : 12, 5), mat('#222428'))
      const lenses = quad ? [18.5, 21.5, 26.5, 29.5] : [20.5, 26.5]
      for (const lx of lenses) {
        fill(px, ellipse(lx, 13.5, 1.4, 1.4), NV_GLOW)
        dot(px, Math.floor(lx), 13, NV)
      }
      break
    }
  }
}

function drawFace(px: Px) {
  paint(px, clipY(M.head, 5, 8), HAIR, false)
  dots(px, [[21, 12], [21, 13], [26, 12], [26, 13]], '#1B1512')
  dots(px, [[20, 13], [27, 13]], '#F4EDE6')
  fill(px, rect(20, 11, 3, 1), HAIR.shadow)
  fill(px, rect(25, 11, 3, 1), HAIR.shadow)
  dots(px, [[24, 14], [24, 15]], SKIN.shadow)
  fill(px, rect(22, 17, 4, 1), '#A5634A')
  fill(px, rect(21, 19, 6, 1), SKIN.shadow)
}

// ---------- composição ----------

/** Contorno externo sutil para a silhueta não sumir no fundo escuro. */
function rim(px: Px) {
  const RIM = '#30353C'
  const filled = new Set(px.keys())
  for (const k of filled) {
    const x = k % W
    const y = Math.floor(k / W)
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= W || ny > 61) continue
      const nk = key(nx, ny)
      if (filled.has(nk) || LEG_GAP.has(nk)) continue
      px.set(nk, RIM)
    }
  }
}

function soldierPixels(gear: Gear): Px {
  const px: Px = new Map()
  const camo = camoPicker(gear.camo)
  drawBackpackBack(px, gear.backpack)
  paint(px, PANTS, camo)
  paint(px, M.pockets, camo)
  paint(px, M.torso, camo)
  paint(px, M.arms, camo)
  paint(px, union(M.hands, M.wrists), SKIN)
  paint(px, rect(16, 38, 16, 3), BELT)
  paint(px, rect(22, 38, 4, 3), mat('#B49B5C'))
  drawBoots(px, gear.boots)
  drawGloves(px, gear.gloves)
  paint(px, M.neck, SKIN)
  paint(px, M.ears, SKIN, false)
  paint(px, M.head, SKIN)
  drawFace(px)
  drawStraps(px, gear.backpack)
  drawVest(px, gear.vest)
  drawHelmet(px, gear.helmet)
  rim(px)
  return px
}

/** Junta pixels vizinhos da mesma cor em retângulos horizontais. */
function runs(px: Px): { x: number; y: number; w: number; c: string }[] {
  const out: { x: number; y: number; w: number; c: string }[] = []
  for (let y = 0; y < H; y++) {
    let x = 0
    while (x < W) {
      const c = px.get(key(x, y))
      if (!c) { x++; continue }
      let w = 1
      while (x + w < W && px.get(key(x + w, y)) === c) w++
      out.push({ x, y, w, c })
      x += w
    }
  }
  return out
}

/** Recorte que mostra a parte do corpo de cada slot (miniaturas da loja). */
const SLOT_FOCUS: Record<Slot, [number, number, number, number]> = {
  helmet: [10, 0, 28, 24],
  vest: [8, 15, 32, 28],
  camo: [0, 0, 48, 64],
  boots: [11, 47, 26, 17],
  gloves: [4, 28, 40, 18],
  backpack: [0, 0, 48, 64],
}

export const Soldier = memo(function Soldier({
  gear,
  height = 128,
  idle = true,
  label = 'Mascote soldado',
  focus,
}: {
  gear: Gear
  height?: number
  idle?: boolean
  label?: string
  /** Mostra só a região do slot, encaixada num quadrado de lado `height`. */
  focus?: Slot
}) {
  const rects = runs(soldierPixels(gear))
  const view = focus ? SLOT_FOCUS[focus] : [0, 0, W, H]
  return (
    <svg
      viewBox={view.join(' ')}
      width={focus ? height : (height * W) / H}
      height={height}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <ellipse cx={24} cy={62.6} rx={12} ry={1.3} fill="#000000" opacity={0.4} />
      <g className={idle ? 'sf-bob' : undefined}>
        {rects.map((r) => (
          <rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
        ))}
      </g>
    </svg>
  )
})
