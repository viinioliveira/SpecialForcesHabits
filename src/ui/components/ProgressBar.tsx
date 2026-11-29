const TONE = { accent: 'bg-accent', gain: 'bg-gain', loss: 'bg-loss' } as const

export function ProgressBar({
  value,
  max,
  tone = 'accent',
  label,
}: {
  value: number
  max: number
  tone?: keyof typeof TONE
  label?: string
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 100
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1 w-full overflow-hidden bg-surface-2"
    >
      <div className={`h-full ${TONE[tone]} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  )
}
