import { useMemo } from 'react'
import { Flame, Gift, Trophy } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAppData } from '../../db/useAppData'
import { addDays, eachDay, todayISO, weekStart } from '../../domain/dates'
import { dayScore, entryKey, goalOn, indexEntries } from '../../domain/scoring'
import { computeStreaks, dayMark, overallStreak, streakReward, type DayMark, type HabitStreak } from '../../domain/streaks'
import type { AppData, Habit, ISODate } from '../../domain/types'
import { Card } from '../components/Card'
import { MonthCalendar } from '../components/MonthCalendar'
import { ProgressBar } from '../components/ProgressBar'

const HEATMAP_WEEKS = 12

const MARK_STYLE: Record<DayMark, string> = {
  met: 'bg-accent',
  partial: 'bg-gain',
  missed: 'bg-loss/80',
  pending: 'border border-muted/60',
  leave: 'bg-muted/40',
  off: 'bg-surface-2',
  before: 'bg-transparent',
  future: 'bg-transparent',
}

const MARK_LABEL: Record<DayMark, string> = {
  met: 'cumprido',
  partial: 'parcial',
  missed: 'perdido',
  pending: 'pendente',
  leave: 'licença',
  off: 'folga',
  before: 'antes do hábito',
  future: 'futuro',
}

const fmtDay = (d: ISODate) => format(parseISO(d), 'EEE dd/MM', { locale: ptBR })

function FlameCount({ n, lit, size = 'md' }: { n: number; lit: boolean; size?: 'md' | 'lg' }) {
  return (
    <span className={`inline-flex items-center gap-1 font-hud font-bold ${lit ? 'text-gain' : 'text-muted'}`}>
      <Flame size={size === 'lg' ? 40 : 18} fill={lit ? 'currentColor' : 'none'} aria-hidden />
      <span className={size === 'lg' ? 'text-5xl' : 'text-lg'}>{n}</span>
    </span>
  )
}

function OverallCard({ data, today }: { data: AppData; today: ISODate }) {
  const o = useMemo(() => overallStreak(data, today), [data, today])
  const entries = useMemo(() => indexEntries(data), [data])
  const leaves = useMemo(() => new Set(data.leaves.map((l) => l.date)), [data])
  const week = eachDay(addDays(today, -6), today).map((d) => ({
    d,
    marks: data.habits.map((h) => dayMark(h, d, today, entries, leaves)),
  }))

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-hud text-xs tracking-[0.2em] text-muted uppercase">Ofensiva geral</p>
          <FlameCount n={o.current} lit={o.doneToday} size="lg" />
          <p className="text-sm text-muted">
            {o.current === 1 ? 'dia seguido' : 'dias seguidos'} · recorde <span className="text-ink">{o.best}</span>
          </p>
        </div>
        <p className={`max-w-36 text-right text-sm ${o.doneToday ? 'text-accent' : 'text-gain'}`}>
          {o.doneToday
            ? 'Missão de hoje garantida.'
            : o.current > 0
              ? 'Cumpra um hábito hoje para manter a ofensiva.'
              : 'Cumpra um hábito hoje para começar.'}
        </p>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1" aria-label="Últimos 7 dias">
        {week.map(({ d, marks }) => {
          const met = marks.some((m) => m === 'met')
          return (
            <li key={d} className="flex flex-col items-center gap-1" title={`${fmtDay(d)}: ${met ? 'cumpriu' : 'não cumpriu'}`}>
              <span className="font-hud text-[11px] text-muted uppercase">
                {format(parseISO(d), 'EEEEE', { locale: ptBR })}
              </span>
              <span
                className={`grid size-9 place-items-center ${met ? 'bg-gain/15 text-gain' : 'bg-surface-2 text-line'} ${
                  d === today ? 'ring-1 ring-muted' : ''
                }`}
              >
                <Flame size={18} fill={met ? 'currentColor' : 'none'} aria-label={met ? 'cumpriu' : 'não cumpriu'} />
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function BonusCard({ data, today }: { data: AppData; today: ISODate }) {
  const bonus = dayScore(data, today, today).bonus
  if (!bonus) return null
  const habit = data.habits.find((h) => h.id === bonus.habitId)
  if (!habit) return null
  return (
    <Card highlight={bonus.earned}>
      <div className="flex items-center gap-3">
        <Gift className={bonus.earned ? 'text-accent' : 'text-gain'} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-hud text-xs tracking-[0.2em] text-muted uppercase">Missão bônus de hoje</p>
          <p className="truncate font-semibold">{habit.name}</p>
        </div>
        <p className={`font-hud text-xl font-bold ${bonus.earned ? 'text-accent' : 'text-gain'}`}>
          {bonus.earned ? '✓ ' : ''}+{bonus.points} pts
        </p>
      </div>
      <p className="mt-2 text-xs text-muted">Sorteada a cada dia entre seus hábitos ativos. Cumpra a meta para levar o extra.</p>
    </Card>
  )
}

function RewardsCard({ streaks }: { streaks: HabitStreak[] }) {
  const all = streaks.flatMap((s) => s.rewards)
  const points = all.reduce((s, r) => s + r.points, 0)
  return (
    <Card title="Prêmios de ofensiva">
      <div className="flex items-center gap-3">
        <Trophy className={all.length > 0 ? 'text-gain' : 'text-muted'} size={32} aria-hidden />
        <div>
          <p className="font-hud text-2xl font-bold">
            {all.length} {all.length === 1 ? 'troféu' : 'troféus'}
          </p>
          <p className="text-sm text-muted">
            <span className="text-gain">+{points} pts</span> de carreira conquistados com metas de ofensiva
          </p>
        </div>
      </div>
    </Card>
  )
}

function Heatmap({ habit, today, entries, leaves }: {
  habit: Habit
  today: ISODate
  entries: Map<string, number>
  leaves: Set<ISODate>
}) {
  const first = addDays(weekStart(today), -7 * (HEATMAP_WEEKS - 1))
  const weeks = Array.from({ length: HEATMAP_WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = addDays(first, w * 7 + i)
      return { d, m: dayMark(habit, d, today, entries, leaves) }
    }),
  )
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`Histórico de ${habit.name} nas últimas ${HEATMAP_WEEKS} semanas`}>
      {weeks.flat().map(({ d, m }) => (
        <span key={d} title={`${fmtDay(d)}: ${MARK_LABEL[m]}`} className={`aspect-square w-full ${MARK_STYLE[m]}`} />
      ))}
    </div>
  )
}

function QuantityTrend({ habit, today, entries }: { habit: Habit; today: ISODate; entries: Map<string, number> }) {
  const days = eachDay(addDays(today, -13), today).filter((d) => d >= habit.createdAt)
  if (days.length < 2) return null
  const vals = days.map((d) => ({ d, v: entries.get(entryKey(habit.id, d)) ?? 0, goal: goalOn(habit, d) }))
  const max = Math.max(1, ...vals.map((x) => Math.max(x.v, x.goal)))
  const goalNow = goalOn(habit, today)
  return (
    <div className="mt-3">
      <p className="mb-1 font-hud text-[11px] tracking-[0.2em] text-muted uppercase">
        Últimos {days.length} dias · meta {goalNow} {habit.unit}
      </p>
      <div className="relative flex h-16 items-end gap-[2px]" role="img" aria-label={`Quantidades de ${habit.name} por dia`}>
        <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted/70" style={{ bottom: `${(goalNow / max) * 100}%` }} />
        {vals.map(({ d, v, goal }) => (
          <div key={d} className="flex h-full flex-1 items-end" title={`${fmtDay(d)}: ${v}/${goal} ${habit.unit ?? ''}`}>
            <div
              className={`w-full rounded-t-[3px] ${v >= goal ? 'bg-accent' : 'bg-gain/70'}`}
              style={{ height: v > 0 ? `${Math.max(4, (v / max) * 100)}%` : '0%' }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

function HabitStatsCard({ habit, streak, icon, today, entries, leaves }: {
  habit: Habit
  streak: HabitStreak
  icon: string
  today: ISODate
  entries: Map<string, number>
  leaves: Set<ISODate>
}) {
  const rate = streak.last30.total > 0 ? Math.round((streak.last30.met / streak.last30.total) * 100) : null
  const cycle = streak.goal > 0 ? streak.current % streak.goal : 0
  return (
    <Card highlight={streak.doneToday}>
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden>{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{habit.name}</p>
          <p className="text-xs text-muted">
            recorde {streak.best} · {rate === null ? 'sem dias avaliados' : `${rate}% em 30 dias`}
            {streak.rewards.length > 0 && <span className="text-gain"> · 🏆 {streak.rewards.length}</span>}
          </p>
        </div>
        <span aria-label={`Ofensiva de ${habit.name}: ${streak.current}`}>
          <FlameCount n={streak.current} lit={streak.doneToday} />
        </span>
      </div>

      {streak.atRisk && <p className="mt-2 text-xs text-gain">Ofensiva em risco: registre hoje.</p>}

      {streak.goal > 0 ? (
        <div className="mt-3 space-y-1">
          <ProgressBar value={cycle} max={streak.goal} tone="gain" label={`Meta de ofensiva de ${habit.name}`} />
          <p className="text-right text-xs text-muted">
            {cycle}/{streak.goal} dias · faltam {streak.toNextReward} para{' '}
            <span className="text-gain">+{streakReward(streak.goal)} pts</span>
          </p>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted">Sem meta de ofensiva. Defina uma em Hábitos para ganhar prêmios.</p>
      )}

      <div className="mt-3">
        <Heatmap habit={habit} today={today} entries={entries} leaves={leaves} />
      </div>
      {habit.kind === 'quantity' && <QuantityTrend habit={habit} today={today} entries={entries} />}
    </Card>
  )
}

function Legend() {
  const items: DayMark[] = ['met', 'partial', 'missed', 'pending', 'leave', 'off']
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
      {items.map((m) => (
        <li key={m} className="flex items-center gap-1">
          <span className={`inline-block size-3 ${MARK_STYLE[m]}`} aria-hidden />
          {MARK_LABEL[m]}
        </li>
      ))}
    </ul>
  )
}

export function StatsScreen() {
  const data = useAppData()
  const today = todayISO()
  const streaks = useMemo(() => (data ? computeStreaks(data, today) : []), [data, today])
  const entries = useMemo(() => (data ? indexEntries(data) : new Map<string, number>()), [data])
  const leaves = useMemo(() => new Set(data?.leaves.map((l) => l.date) ?? []), [data])
  if (!data) return null

  const icons = new Map(data.specialties.map((s) => [s.id, s.icon]))
  const byId = new Map(streaks.map((s) => [s.habitId, s]))
  const active = data.habits
    .filter((h) => !h.archivedAt)
    .sort((a, b) => (byId.get(b.id)?.current ?? 0) - (byId.get(a.id)?.current ?? 0))

  return (
    <div className="space-y-4">
      <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Evolução</h1>
      {active.length === 0 ? (
        <Card>
          <p className="text-center text-muted">Cadastre hábitos para acompanhar ofensivas e estatísticas.</p>
        </Card>
      ) : (
        <>
          <OverallCard data={data} today={today} />
          <BonusCard data={data} today={today} />
          <RewardsCard streaks={streaks} />
          <MonthCalendar data={data} today={today} entries={entries} leaves={leaves} />
          <div className="flex items-end justify-between">
            <p className="font-hud text-xs tracking-[0.2em] text-muted uppercase">Por hábito</p>
            <p className="font-hud text-[11px] text-muted">últimas {HEATMAP_WEEKS} semanas</p>
          </div>
          <Legend />
          {active.map((h) => (
            <HabitStatsCard
              key={h.id}
              habit={h}
              streak={byId.get(h.id)!}
              icon={icons.get(h.specialtyId) ?? '🎯'}
              today={today}
              entries={entries}
              leaves={leaves}
            />
          ))}
        </>
      )}
    </div>
  )
}
