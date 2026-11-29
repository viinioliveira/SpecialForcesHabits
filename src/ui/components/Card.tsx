import type { ReactNode } from 'react'

const CUT = 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)'

/** Cartão com canto cortado estilo HUD. */
export function Card({
  title,
  aside,
  children,
  className = '',
  highlight = false,
}: {
  title?: string
  aside?: ReactNode
  children: ReactNode
  className?: string
  highlight?: boolean
}) {
  return (
    <section className={`p-px ${highlight ? 'bg-accent' : 'bg-line'} ${className}`} style={{ clipPath: CUT }}>
      <div className="bg-surface p-4" style={{ clipPath: CUT }}>
        {(title || aside) && (
          <header className="mb-3 flex items-center justify-between gap-2">
            {title && (
              <h2 className="font-hud text-xs font-semibold tracking-[0.2em] text-muted uppercase">{title}</h2>
            )}
            {aside}
          </header>
        )}
        {children}
      </div>
    </section>
  )
}
