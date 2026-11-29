import { rankInfo, type RankGroup } from '../../domain/ranks'

const SILVER = '#C9CDD3'
const GOLD = '#E0A33A'
const OLIVE = '#8FA65A'

/** Divisas, arcos e emblema central por grupo de praça. Desenho original, geométrico. */
const ENLISTED: Partial<Record<RankGroup, { chevrons: number; rockers: number; device?: 'diamond' | 'ring' | 'star' }>> = {
  pfc: { chevrons: 1, rockers: 0 },
  lcpl: { chevrons: 1, rockers: 1 },
  cpl: { chevrons: 2, rockers: 0 },
  sgt: { chevrons: 3, rockers: 0 },
  ssgt: { chevrons: 3, rockers: 1 },
  gysgt: { chevrons: 3, rockers: 2 },
  msgt: { chevrons: 3, rockers: 3 },
  '1stsgt': { chevrons: 3, rockers: 3, device: 'diamond' },
  mgysgt: { chevrons: 3, rockers: 3, device: 'ring' },
  sgtmaj: { chevrons: 3, rockers: 3, device: 'star' },
}

const starPath = (cx: number, cy: number, r: number) => {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 === 0 ? r : r * 0.45
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

function Chevron({ y }: { y: number }) {
  return <path d={`M10 ${y + 10} L32 ${y} L54 ${y + 10} L54 ${y + 15} L32 ${y + 5} L10 ${y + 15} Z`} fill={SILVER} />
}

function Rocker({ y }: { y: number }) {
  return <path d={`M10 ${y} Q32 ${y + 10} 54 ${y} L54 ${y + 5} Q32 ${y + 15} 10 ${y + 5} Z`} fill={SILVER} />
}

function Enlisted({ group }: { group: RankGroup }) {
  const spec = ENLISTED[group]!
  const top = spec.rockers > 0 ? 6 : 14
  return (
    <>
      {Array.from({ length: spec.chevrons }, (_, i) => <Chevron key={`c${i}`} y={top + i * 7} />)}
      {Array.from({ length: spec.rockers }, (_, i) => (
        <Rocker key={`r${i}`} y={top + spec.chevrons * 7 + 12 + i * 6} />
      ))}
      {spec.device === 'diamond' && <path d="M32 33 L37 39 L32 45 L27 39 Z" fill={OLIVE} />}
      {spec.device === 'ring' && <circle cx="32" cy="39" r="4.5" fill="none" stroke={OLIVE} strokeWidth="2.5" />}
      {spec.device === 'star' && <polygon points={starPath(32, 39, 6)} fill={OLIVE} />}
    </>
  )
}

function Officer({ group }: { group: RankGroup }) {
  switch (group) {
    case '2ndlt':
      return <rect x="26" y="12" width="12" height="40" rx="2" fill={GOLD} />
    case 'capt':
      return (
        <>
          <rect x="18" y="12" width="10" height="40" rx="2" fill={SILVER} />
          <rect x="36" y="12" width="10" height="40" rx="2" fill={SILVER} />
        </>
      )
    case 'maj':
    case 'ltcol':
      return (
        <path
          d="M32 8 C44 18 46 32 32 56 C18 32 20 18 32 8 Z M32 16 L32 50"
          fill={group === 'maj' ? GOLD : SILVER}
          stroke="#0A0B0D"
          strokeWidth="1.5"
        />
      )
    default:
      // Colonel: asas estilizadas com estrela central
      return (
        <>
          <path d="M32 30 L6 18 L10 28 L4 30 L12 36 L8 40 L32 40 Z" fill={SILVER} />
          <path d="M32 30 L58 18 L54 28 L60 30 L52 36 L56 40 L32 40 Z" fill={SILVER} />
          <polygon points={starPath(32, 30, 9)} fill={GOLD} />
        </>
      )
  }
}

export function RankInsignia({ level, size = 64 }: { level: number; size?: number }) {
  const info = rankInfo(level)
  const officer = ['2ndlt', 'capt', 'maj', 'ltcol', 'col'].includes(info.group)
  return (
    <svg role="img" aria-label={info.name} width={size} height={size} viewBox="0 0 64 64">
      {info.group === 'recruit' ? (
        <rect x="12" y="28" width="40" height="8" rx="1" fill="none" stroke={SILVER} strokeWidth="2" />
      ) : officer ? (
        <Officer group={info.group} />
      ) : (
        <Enlisted group={info.group} />
      )}
      {info.sub > 0 && (
        <g>
          {Array.from({ length: info.sub }, (_, i) => (
            <polygon key={i} points={starPath(32 + (i - (info.sub - 1) / 2) * 9, 59, 3.4)} fill={GOLD} />
          ))}
        </g>
      )}
      {info.serviceStars > 0 && (
        <text x="32" y="62" textAnchor="middle" fontSize="10" fontWeight="700" fill={GOLD} fontFamily="Rajdhani, sans-serif">
          ★{info.serviceStars}
        </text>
      )}
    </svg>
  )
}
