import { useMemo } from 'react'
import { useAppData } from '../../db/useAppData'
import { todayISO } from '../../domain/dates'
import { BADGE_THRESHOLDS, computeSpecialist } from '../../domain/specialist'
import { BadgeIcon, TIER_LABEL } from '../components/BadgeIcon'
import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'

export function BadgesScreen() {
  const data = useAppData()
  const today = todayISO()
  const standings = useMemo(() => (data ? computeSpecialist(data, today) : []), [data, today])
  if (!data) return null
  const specs = new Map(data.specialties.map((s) => [s.id, s]))

  return (
    <div className="space-y-4">
      <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Brevês</h1>
      <p className="text-sm text-muted">
        Pontos de especialista vêm do que você faz além da meta. Básico {BADGE_THRESHOLDS.basic} · Avançado{' '}
        {BADGE_THRESHOLDS.advanced} · Mestre {BADGE_THRESHOLDS.master}. Brevês nunca são perdidos.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {standings.map((st) => {
          const s = specs.get(st.specialtyId)
          if (!s) return null
          return (
            <Card key={st.specialtyId} highlight={st.tier === 'master'}>
              <div className="flex flex-col items-center gap-1 text-center">
                <BadgeIcon tier={st.tier} icon={s.icon} />
                <p className="font-hud font-semibold uppercase">{s.name}</p>
                <p className={`font-hud text-sm ${st.tier === 'none' ? 'text-muted' : 'text-gain'}`}>
                  {TIER_LABEL[st.tier]}
                </p>
                <p className="font-hud text-xs text-muted">
                  {st.points} PE{st.nextAt !== null ? ` / ${st.nextAt}` : ''}
                </p>
              </div>
              {st.nextAt !== null && (
                <div className="mt-2">
                  <ProgressBar value={st.points} max={st.nextAt} tone="gain" />
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
