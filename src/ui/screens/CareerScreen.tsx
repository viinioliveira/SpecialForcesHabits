import { useEffect, useMemo, useRef } from 'react'
import { format, parseISO } from 'date-fns'
import { useAppData } from '../../db/useAppData'
import { computeCareer } from '../../domain/career'
import { todayISO } from '../../domain/dates'
import { COLONEL_LEVEL, MAX_LEVEL, minPointsForLevel, rankInfo } from '../../domain/ranks'
import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'
import { RankInsignia } from '../components/RankInsignia'

export function CareerScreen() {
  const data = useAppData()
  const today = todayISO()
  const career = useMemo(() => (data ? computeCareer(data, today) : null), [data, today])
  const currentRef = useRef<HTMLLIElement>(null)

  useEffect(() => {
    currentRef.current?.scrollIntoView?.({ block: 'center' })
  }, [career?.level])

  if (!career) return null
  const info = rankInfo(career.level)
  const atMax = career.level >= MAX_LEVEL
  const floor = minPointsForLevel(career.level)
  const next = atMax ? floor : minPointsForLevel(career.level + 1)
  const weeks = career.weeks.slice(-12)
  const maxAbs = Math.max(1, ...weeks.map((w) => Math.abs(w.merit)))
  // Lista: todas as patentes até Colonel, mais a estrela atual e a próxima.
  const listTop = Math.min(MAX_LEVEL, Math.max(COLONEL_LEVEL, career.level + 1))
  const levels = Array.from({ length: listTop + 1 }, (_, i) => i)

  return (
    <div className="space-y-4">
      <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Carreira</h1>

      <Card>
        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <div className="grid size-32 place-items-center border border-line bg-surface-2">
            <RankInsignia level={career.level} size={104} />
          </div>
          <p className="font-hud text-3xl font-bold uppercase">{info.name}</p>
          <p className="font-hud text-muted">
            Nível {career.level} · <span className="text-gain">{career.points} pts</span>
          </p>
        </div>
        <ProgressBar value={career.points - floor} max={next - floor} label="Progresso até a próxima patente" />
        <p className="mt-1 text-right text-xs text-muted">
          {atMax ? 'Patente máxima' : `${next - career.points} pts para ${rankInfo(career.level + 1).name}`}
        </p>
      </Card>

      <Card title="Últimas semanas">
        {weeks.length === 0 ? (
          <p className="text-sm text-muted">Sem histórico ainda.</p>
        ) : (
          <div className="flex h-32 items-stretch gap-1">
            {weeks.map((w) => (
              <div key={w.start} className="flex flex-1 flex-col items-center" title={`${w.start}: ${w.merit} pts`}>
                <div className="flex w-full flex-1 flex-col justify-end">
                  {w.merit > 0 && (
                    <div className="w-full bg-accent" style={{ height: `${(w.merit / maxAbs) * 50}%` }} />
                  )}
                </div>
                <div className="h-px w-full bg-line" />
                <div className="flex w-full flex-1 flex-col justify-start">
                  {w.merit < 0 && <div className="w-full bg-loss" style={{ height: `${(-w.merit / maxAbs) * 50}%` }} />}
                </div>
                <span className="mt-1 font-hud text-[10px] text-muted">
                  {w.perfect ? '★' : format(parseISO(w.start), 'dd/MM')}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Escala de patentes">
        <ol className="max-h-96 divide-y divide-line overflow-y-auto">
          {levels.map((l) => {
            const r = rankInfo(l)
            const current = l === career.level
            return (
              <li
                key={l}
                ref={current ? currentRef : undefined}
                aria-current={current ? 'true' : undefined}
                className={`flex items-center gap-3 py-2 ${current ? 'bg-accent/10' : ''} ${l > career.level ? 'opacity-40' : ''}`}
              >
                <span className="w-8 text-right font-hud text-xs text-muted">{l}</span>
                <RankInsignia level={l} size={32} />
                <span className={`flex-1 font-hud font-semibold uppercase ${current ? 'text-accent' : ''}`}>{r.name}</span>
                <span className="font-hud text-xs text-muted">{minPointsForLevel(l)}</span>
              </li>
            )
          })}
        </ol>
      </Card>
    </div>
  )
}
