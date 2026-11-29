import type { BadgeTier } from '../../domain/specialist'

const TIER_COLOR: Record<BadgeTier, string> = {
  none: '#3A3F47',
  basic: '#B87333',
  advanced: '#C9CDD3',
  master: '#E0A33A',
}

export const TIER_LABEL: Record<BadgeTier, string> = {
  none: 'Sem brevê',
  basic: 'Básico',
  advanced: 'Avançado',
  master: 'Mestre',
}

/** Brevê: asas estilizadas em volta do emblema da especialidade. */
export function BadgeIcon({ tier, icon, size = 72 }: { tier: BadgeTier; icon: string; size?: number }) {
  const c = TIER_COLOR[tier]
  return (
    <svg role="img" aria-label={`Brevê ${TIER_LABEL[tier]}`} width={size} height={size * 0.6} viewBox="0 0 100 60">
      <g fill={c} opacity={tier === 'none' ? 0.6 : 1}>
        <path d="M38 30 L2 14 L8 22 L0 24 L10 30 L4 34 L14 38 L10 42 L38 40 Z" />
        <path d="M62 30 L98 14 L92 22 L100 24 L90 30 L96 34 L86 38 L90 42 L62 40 Z" />
      </g>
      <circle cx="50" cy="32" r="16" fill="#14161A" stroke={c} strokeWidth="3" />
      {tier === 'master' && <circle cx="50" cy="32" r="20" fill="none" stroke={c} strokeWidth="1" />}
      <text
        x="50"
        y="38"
        textAnchor="middle"
        fontSize="16"
        style={{ filter: tier === 'none' ? 'grayscale(1)' : undefined }}
      >
        {icon}
      </text>
    </svg>
  )
}
