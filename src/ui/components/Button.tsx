import type { ButtonHTMLAttributes } from 'react'

const VARIANT = {
  primary: 'bg-accent text-night hover:brightness-110',
  ghost: 'border border-line bg-surface-2 text-ink hover:border-accent',
  danger: 'border border-loss/60 bg-loss/10 text-loss hover:bg-loss/20',
} as const

export function Button({
  variant = 'ghost',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANT }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-4 font-hud text-sm font-semibold tracking-wider uppercase transition active:scale-[0.97] disabled:opacity-40 ${VARIANT[variant]} ${className}`}
      {...props}
    />
  )
}
