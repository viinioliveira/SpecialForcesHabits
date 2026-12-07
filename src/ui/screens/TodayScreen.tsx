import { useMemo, useState } from 'react'
import { Check, Flame, Gift, Minus, Plus, Trophy } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { motion } from 'motion/react'
import { ptBR } from 'date-fns/locale'
import { useAppData } from '../../db/useAppData'
import { setEntry } from '../../db/repo'
import { computeCareer } from '../../domain/career'
import { addDays, todayISO } from '../../domain/dates'
import { MAX_LEVEL, minPointsForLevel, rankInfo } from '../../domain/ranks'
import { dayScore, entryKey, goalOn, habitResult, indexEntries, isActiveOn } from '../../domain/scoring'
import { addAmount, formatAmount, unitSteps } from '../../domain/units'
import { computeStreaks, type HabitStreak, type StreakReward } from '../../domain/streaks'
import type { AppData, Habit, ISODate } from '../../domain/types'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'
import { RankInsignia } from '../components/RankInsignia'

const DAY_LABELS = ['Hoje', 'Ontem', 'Anteontem']

export function RankHeader({
  data,
  today,
  onOpen,
}: {
  data: AppData
  today: ISODate
  onOpen?: () => void
}) {
  const career = useMemo(() => computeCareer(data, today), [data, today])
  const info = rankInfo(career.level)
  const atMax = career.level >= MAX_LEVEL
  const floor = minPointsForLevel(career.level)
  const next = atMax ? floor : minPointsForLevel(career.level + 1)
  const nextInfo = rankInfo(career.level + 1)

  const rank = (
    <motion.div
      key={career.level}
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', damping: 16, stiffness: 150 }}
      className="relative grid size-52 place-items-center"
    >
      <div aria-hidden className="absolute inset-0 rounded-full bg-gain/10 blur-2xl" />
      <div aria-hidden className="absolute inset-[30px] rotate-45 border border-line bg-night/80" />
      <div aria-hidden className="absolute inset-[30px] rotate-45 border border-gain/25 [clip-path:polygon(0_0,100%_0,100%_18%,0_18%)]" />
      <div className="relative">
        <RankInsignia level={career.level} size={120} />
      </div>
    </motion.div>
  )

  return (
    <section className="camo relative overflow-hidden border border-line">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night/30 via-night/10 to-night/90" />
      <div className="relative px-5 pt-5 pb-5">
        <div className="flex items-center justify-between font-hud text-[11px] tracking-[0.35em] text-muted uppercase">
          <span>Patente</span>
          <span>Nível {career.level}</span>
        </div>
        <div className="my-2 flex justify-center">
          {onOpen ? (
            <button type="button" onClick={onOpen} aria-label={`Patente ${info.name}, ver carreira`}>
              {rank}
            </button>
          ) : (
            rank
          )}
        </div>
        <div className="text-center">
          <p className="font-hud text-4xl leading-none font-bold tracking-wider uppercase">{info.name}</p>
          <p className="mt-2 font-hud text-sm tracking-[0.3em] text-gain uppercase">{career.points} pts</p>
        </div>
        <div className="mt-5 space-y-1.5">
          <ProgressBar thick value={career.points - floor} max={next - floor} label="Progresso até a próxima patente" />
          <div className="flex items-center justify-between font-hud text-xs text-muted uppercase">
            <span>{info.short}</span>
            {atMax ? (
              <span className="text-gain">Patente máxima</span>
            ) : (
              <span className="flex items-center gap-1.5">
                faltam <span className="text-gain">{Math.max(0, next - career.points)}</span> p/ {nextInfo.short}
                <RankInsignia level={career.level + 1} size={22} />
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function HabitRow({
  habit,
  date,
  value,
  icon,
  streak,
  bonus,
  reward,
  onSet,
}: {
  habit: Habit
  date: ISODate
  value: number | undefined
  icon: string
  streak?: HabitStreak
  /** Pontos extras se este for o hábito bônus do dia. */
  bonus?: number
  reward?: StreakReward
  onSet: (v: number) => void
}) {
  const [editing, setEditing] = useState(false)
  const result = habitResult(habit, date, value)
  const met = value !== undefined && result.status === 'met'
  const goal = goalOn(habit, date)
  const current = value ?? 0
  const steps = unitSteps(habit.unit)

  return (
    <Card highlight={met}>
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{habit.name}</p>
          {bonus !== undefined && (
            <p className={`flex items-center gap-1 font-hud text-xs font-bold tracking-wider uppercase ${met ? 'text-accent' : 'text-gain'}`}>
              <Gift size={14} aria-hidden /> Bônus do dia +{bonus} pts{met ? ' ✓' : ''}
            </p>
          )}
          {habit.kind === 'quantity' && (
            <>
              {editing ? (
                <input
                  type="number"
                  inputMode="decimal"
                  autoFocus
                  aria-label={`Valor de ${habit.name}`}
                  defaultValue={current ? String(current).replace('.', ',') : ''}
                  className="mt-1 w-24 border border-line bg-surface-2 px-2 py-1 font-hud text-lg"
                  onBlur={(e) => {
                    setEditing(false)
                    onSet(Math.max(0, Number(e.target.value.replace(',', '.')) || 0))
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className={`font-hud text-lg ${met ? 'text-accent' : 'text-muted'}`}
                >
                  {formatAmount(current)}/{formatAmount(goal)} {habit.unit}
                </button>
              )}
              <div className="mt-2">
                <ProgressBar value={current} max={goal} tone={met ? 'accent' : 'gain'} />
              </div>
            </>
          )}
        </div>
        {streak && streak.current > 0 && (
          <span
            className={`flex items-center gap-0.5 font-hud text-lg font-bold ${streak.doneToday ? 'text-gain' : 'text-muted'}`}
            aria-label={`Ofensiva de ${streak.current} dias`}
            title={streak.goal > 0 ? `Meta de ofensiva: ${streak.goal} dias` : undefined}
          >
            <Flame size={18} fill={streak.doneToday ? 'currentColor' : 'none'} aria-hidden />
            {streak.current}
          </span>
        )}
        {met && <Check aria-label={`${habit.name} cumprido`} className="text-accent" />}
      </div>

      {reward && (
        <p className="mt-3 flex items-center gap-2 border border-gain/60 bg-gain/10 px-3 py-2 text-sm text-gain">
          <Trophy size={16} aria-hidden /> Meta de ofensiva de {reward.goal} dias cumprida! +{reward.points} pts
        </p>
      )}

      {habit.kind === 'quantity' ? (
        <div className="mt-3 flex gap-2">
          <Button aria-label={`-${formatAmount(steps[1])} ${habit.name}`} onClick={() => onSet(addAmount(current, -steps[1]))}>
            <Minus size={16} />
          </Button>
          {steps.map((n) => (
            <Button key={n} aria-label={`+${formatAmount(n)} ${habit.name}`} className="flex-1" onClick={() => onSet(addAmount(current, n))}>
              <Plus size={14} />
              {formatAmount(n)}
            </Button>
          ))}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            aria-label={`Sim ${habit.name}`}
            variant={value === 1 ? 'primary' : 'ghost'}
            onClick={() => onSet(1)}
          >
            Sim
          </Button>
          <Button
            aria-label={`Não ${habit.name}`}
            variant={value === 0 ? 'danger' : 'ghost'}
            onClick={() => onSet(0)}
          >
            Não
          </Button>
        </div>
      )}
    </Card>
  )
}

export function TodayScreen({
  onGoHabits,
  onGoCareer,
}: {
  onGoHabits?: () => void
  onGoCareer?: () => void
}) {
  const data = useAppData()
  const today = todayISO()
  const [offset, setOffset] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const date = addDays(today, -offset)

  if (!data) return null

  const entries = indexEntries(data)
  const icons = new Map(data.specialties.map((s) => [s.id, s.icon]))
  const active = data.habits.filter((h) => isActiveOn(h, date))
  const onLeave = data.leaves.some((l) => l.date === date)
  const score = dayScore(data, date, today)
  const streaks = new Map(computeStreaks(data, today).map((s) => [s.habitId, s]))

  const set = (habitId: string) => async (v: number) => {
    try {
      setError(null)
      await setEntry(habitId, date, v, today)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <RankHeader data={data} today={today} onOpen={onGoCareer} />

      <div className="flex items-end justify-between">
        <div>
          <p className="font-hud text-xs tracking-[0.2em] text-muted uppercase">Missão do dia</p>
          <p className="font-hud text-xl font-bold capitalize">
            {format(parseISO(date), "EEEE, dd/MM", { locale: ptBR })}
          </p>
        </div>
        <p className="font-hud text-lg text-gain" aria-label="Pontos do dia">
          {score.merit >= 0 ? '+' : ''}
          {score.merit} pts{score.perfect ? ' ★' : ''}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-surface-2 p-1" role="tablist" aria-label="Dia">
        {DAY_LABELS.map((label, i) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={offset === i}
            onClick={() => setOffset(i)}
            className={`min-h-10 font-hud text-sm font-semibold tracking-wider uppercase ${
              offset === i ? 'bg-accent text-night' : 'text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="border border-loss/60 bg-loss/10 p-3 text-sm text-loss">{error}</p>}

      {onLeave ? (
        <Card>
          <p className="text-center font-hud tracking-widest text-gain uppercase">Em licença — dia não avaliado</p>
        </Card>
      ) : active.length === 0 ? (
        <Card>
          <p className="mb-3 text-center text-muted">Nenhum hábito ativo neste dia</p>
          {onGoHabits && (
            <Button variant="primary" className="w-full" onClick={onGoHabits}>
              Cadastrar hábitos
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {active.map((h) => (
            <HabitRow
              key={`${h.id}-${date}`}
              habit={h}
              date={date}
              value={entries.get(entryKey(h.id, date))}
              icon={icons.get(h.specialtyId) ?? '🎯'}
              streak={streaks.get(h.id)}
              bonus={score.bonus?.habitId === h.id ? score.bonus.points : undefined}
              reward={streaks.get(h.id)?.rewards.find((r) => r.date === date)}
              onSet={set(h.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
