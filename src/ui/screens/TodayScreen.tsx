import { useMemo, useState } from 'react'
import { Check, Flame, Gift, Minus, Plus, Trophy } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { motion } from 'motion/react'
import { ptBR } from 'date-fns/locale'
import { useAppData, useLoadout } from '../../db/useAppData'
import { setEntry } from '../../db/repo'
import { computeCareer } from '../../domain/career'
import { addDays, todayISO } from '../../domain/dates'
import { MAX_LEVEL, minPointsForLevel, rankInfo } from '../../domain/ranks'
import { dayScore, entryKey, goalOn, habitResult, indexEntries, isActiveOn } from '../../domain/scoring'
import { affordableCount, EMPTY_LOADOUT, equippedItems, shopBalance, SLOTS, type Slot } from '../../domain/shop'
import { computeStreaks, type HabitStreak, type StreakReward } from '../../domain/streaks'
import type { AppData, Habit, ISODate } from '../../domain/types'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ProgressBar } from '../components/ProgressBar'
import { RankInsignia } from '../components/RankInsignia'
import { Soldier } from '../components/Soldier'

const DAY_LABELS = ['Hoje', 'Ontem', 'Anteontem']

export function RankHeader({
  data,
  today,
  onOpen,
  onOpenBarracks,
}: {
  data: AppData
  today: ISODate
  onOpen?: () => void
  onOpenBarracks?: () => void
}) {
  const career = useMemo(() => computeCareer(data, today), [data, today])
  const loadout = useLoadout() ?? EMPTY_LOADOUT
  const info = rankInfo(career.level)
  const atMax = career.level >= MAX_LEVEL
  const floor = minPointsForLevel(career.level)
  const next = atMax ? floor : minPointsForLevel(career.level + 1)
  const nextInfo = rankInfo(career.level + 1)
  const eq = equippedItems(loadout)
  const gear = Object.fromEntries(SLOTS.map(({ id }) => [id, eq[id].id])) as Record<Slot, string>
  const newItems = affordableCount(loadout, career.level, shopBalance(career.points, loadout))

  const rank = (
    <div className="flex flex-col items-center">
      <motion.div
        key={career.level}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 14, stiffness: 160 }}
        className="grid size-32 place-items-center border border-accent/40 bg-surface-2 shadow-[0_0_40px_-8px] shadow-accent/50"
      >
        <RankInsignia level={career.level} size={108} />
      </motion.div>
    </div>
  )

  return (
    <Card highlight>
      <div className="relative overflow-hidden px-1 pt-2 pb-1">
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 size-56 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl"
        />
        <p className="relative text-center font-hud text-xs tracking-[0.3em] text-muted uppercase">Sua patente</p>
        <div className="relative my-3 flex items-end justify-center gap-5">
          <button
            type="button"
            onClick={onOpenBarracks}
            disabled={!onOpenBarracks}
            aria-label={newItems > 0 ? `Abrir quartel, ${newItems} itens disponíveis` : 'Abrir quartel'}
            className="relative flex flex-col items-center"
          >
            <Soldier gear={gear} height={160} label="Seu soldado" />
            {onOpenBarracks && (
              <span className="mt-1 font-hud text-[11px] tracking-widest text-muted uppercase">Quartel</span>
            )}
            {newItems > 0 && (
              <span className="absolute -top-1 -right-2 grid min-w-5 place-items-center bg-gain px-1 font-hud text-xs font-bold text-night">
                {newItems}
              </span>
            )}
          </button>
          {onOpen ? (
            <button type="button" onClick={onOpen} aria-label={`Patente ${info.name}, ver carreira`}>
              {rank}
            </button>
          ) : (
            rank
          )}
        </div>
        <div className="relative text-center">
          <p className="font-hud text-3xl leading-none font-bold tracking-wide uppercase">{info.name}</p>
          <p className="mt-1 font-hud text-sm tracking-widest text-muted uppercase">
            Nível {career.level} · <span className="text-gain">{career.points} pts</span>
          </p>
        </div>
        <div className="relative mt-4 space-y-1.5">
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
    </Card>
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
                  defaultValue={current || ''}
                  className="mt-1 w-24 border border-line bg-surface-2 px-2 py-1 font-hud text-lg"
                  onBlur={(e) => {
                    setEditing(false)
                    onSet(Math.max(0, Number(e.target.value) || 0))
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className={`font-hud text-lg ${met ? 'text-accent' : 'text-muted'}`}
                >
                  {current}/{goal} {habit.unit}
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
          <Button aria-label={`-5 ${habit.name}`} onClick={() => onSet(Math.max(0, current - 5))}>
            <Minus size={16} />
          </Button>
          {[1, 5, 10].map((n) => (
            <Button key={n} aria-label={`+${n} ${habit.name}`} className="flex-1" onClick={() => onSet(current + n)}>
              <Plus size={14} />
              {n}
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
  onGoBarracks,
}: {
  onGoHabits?: () => void
  onGoCareer?: () => void
  onGoBarracks?: () => void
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
      <RankHeader data={data} today={today} onOpen={onGoCareer} onOpenBarracks={onGoBarracks} />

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
