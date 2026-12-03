import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { weekday } from '../../domain/dates'
import {
  countMarks,
  habitMonthMarks,
  monthOf,
  shiftMonth,
  type MonthCounts,
} from '../../domain/monthly'
import type { DayMark } from '../../domain/streaks'
import type { AppData, ISODate } from '../../domain/types'
import { Card } from './Card'

const ALL = '__all__'
const WEEK_HEAD = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']

type Cell = 'done' | 'some' | 'partial' | 'missed' | 'pending' | 'leave' | 'none'

const CELL_STYLE: Record<Cell, string> = {
  done: 'bg-accent text-night font-bold',
  some: 'bg-accent/35 text-ink',
  partial: 'bg-gain text-night font-bold',
  missed: 'bg-loss/80 text-ink',
  pending: 'border border-muted/60 text-ink',
  leave: 'bg-muted/30 text-muted',
  none: 'text-muted/50',
}

const CELL_LABEL: Record<Cell, string> = {
  done: 'fez',
  some: 'fez parte dos hábitos',
  partial: 'parcial',
  missed: 'não fez',
  pending: 'pendente',
  leave: 'licença',
  none: 'sem hábito',
}

const fromMark = (m: DayMark): Cell =>
  m === 'met' ? 'done' : m === 'partial' ? 'partial' : m === 'missed' ? 'missed' : m === 'pending' ? 'pending' : m === 'leave' ? 'leave' : 'none'

/** Dia com vários hábitos: todos cumpridos, alguns, nenhum, ou ainda pendente. */
function combine(marks: DayMark[]): { cell: Cell; done: number; total: number } {
  const c = countMarks(marks)
  if (c.scheduled === 0) return { cell: marks.includes('leave') ? 'leave' : 'none', done: 0, total: 0 }
  if (c.done === c.scheduled) return { cell: 'done', done: c.done, total: c.scheduled }
  if (c.done > 0) return { cell: 'some', done: c.done, total: c.scheduled }
  if (c.pending > 0) return { cell: 'pending', done: 0, total: c.scheduled }
  return { cell: 'missed', done: 0, total: c.scheduled }
}

const sum = (a: MonthCounts, b: MonthCounts): MonthCounts => ({
  done: a.done + b.done,
  partial: a.partial + b.partial,
  missed: a.missed + b.missed,
  pending: a.pending + b.pending,
  scheduled: a.scheduled + b.scheduled,
})
const ZERO: MonthCounts = { done: 0, partial: 0, missed: 0, pending: 0, scheduled: 0 }

function rate(c: MonthCounts): number | null {
  const judged = c.done + c.partial + c.missed
  return judged > 0 ? Math.round((c.done / judged) * 100) : null
}

function Stat({ label, value, swatch }: { label: string; value: number; swatch: string }) {
  return (
    <div className="bg-surface-2 px-2 py-2 text-center">
      <p className="font-hud text-2xl leading-none font-bold">{value}</p>
      <p className="mt-1 flex items-center justify-center gap-1 font-hud text-[11px] tracking-wider text-muted uppercase">
        <span className={`inline-block size-2 ${swatch}`} aria-hidden />
        {label}
      </p>
    </div>
  )
}

export function MonthCalendar({
  data,
  today,
  entries,
  leaves,
}: {
  data: AppData
  today: ISODate
  entries: Map<string, number>
  leaves: Set<ISODate>
}) {
  const current = monthOf(today)
  const [month, setMonth] = useState(current)
  const [habitId, setHabitId] = useState(ALL)
  const first = data.habits.reduce((m, h) => (h.createdAt < m ? h.createdAt : m), today)
  const minMonth = monthOf(first)

  // hábitos que existiram em algum dia do mês exibido
  const habits = data.habits.filter(
    (h) => h.createdAt < shiftMonth(month, 1) && (!h.archivedAt || h.archivedAt > month),
  )
  const selected = habits.find((h) => h.id === habitId)
  const icons = new Map(data.specialties.map((s) => [s.id, s.icon]))

  const perHabit = habits.map((h) => ({ habit: h, days: habitMonthMarks(h, month, today, entries, leaves) }))

  const days = perHabit[0]?.days.map((d) => d.date) ?? []
  const cells = days.map((date, i) => {
    if (selected) {
      const mark = perHabit.find((p) => p.habit.id === selected.id)!.days[i].mark
      return { date, cell: fromMark(mark), done: 0, total: 0 }
    }
    return { date, ...combine(perHabit.map((p) => p.days[i].mark)) }
  })

  const counts = selected
    ? countMarks(perHabit.find((p) => p.habit.id === selected.id)!.days.map((d) => d.mark))
    : perHabit.reduce((acc, p) => sum(acc, countMarks(p.days.map((d) => d.mark))), ZERO)
  const pct = rate(counts)
  const lead = days.length ? (weekday(days[0]) + 6) % 7 : 0
  const title = format(parseISO(month), 'MMMM yyyy', { locale: ptBR })

  return (
    <Card title="Calendário mensal">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Mês anterior"
          disabled={month <= minMonth}
          onClick={() => setMonth(shiftMonth(month, -1))}
          className="min-h-11 min-w-11 text-muted disabled:opacity-30"
        >
          <ChevronLeft className="mx-auto" />
        </button>
        <p className="font-hud text-lg font-bold capitalize" aria-live="polite">{title}</p>
        <button
          type="button"
          aria-label="Próximo mês"
          disabled={month >= current}
          onClick={() => setMonth(shiftMonth(month, 1))}
          className="min-h-11 min-w-11 text-muted disabled:opacity-30"
        >
          <ChevronRight className="mx-auto" />
        </button>
      </div>

      <div className="-mx-4 mt-1 overflow-x-auto px-4" role="tablist" aria-label="Hábito do calendário">
        <div className="flex gap-1">
          {[{ id: ALL, name: 'Todos' }, ...habits].map((h) => (
            <button
              key={h.id}
              type="button"
              role="tab"
              aria-selected={habitId === h.id || (h.id === ALL && !selected)}
              onClick={() => setHabitId(h.id)}
              className={`min-h-9 shrink-0 px-3 text-sm whitespace-nowrap ${
                habitId === h.id || (h.id === ALL && !selected) ? 'bg-accent font-semibold text-night' : 'bg-surface-2 text-muted'
              }`}
            >
              {'specialtyId' in h ? `${icons.get(h.specialtyId) ?? '🎯'} ` : ''}
              {h.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEK_HEAD.map((d, i) => (
          <span key={i} className="font-hud text-[11px] text-muted" aria-hidden>{d}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {cells.map(({ date, cell, done, total }) => {
          const n = Number(date.slice(8))
          const detail = !selected && total > 1 ? ` (${done} de ${total})` : ''
          const label = `${format(parseISO(date), "d 'de' MMMM", { locale: ptBR })}: ${CELL_LABEL[cell]}${detail}`
          return (
            <div
              key={date}
              title={label}
              aria-label={label}
              className={`flex aspect-square flex-col items-center justify-center font-hud text-sm ${CELL_STYLE[cell]} ${
                date === today ? 'ring-2 ring-ink' : ''
              } ${date > today ? 'opacity-40' : ''}`}
            >
              <span className="leading-none">{n}</span>
              {!selected && total > 1 && date <= today && (
                <span className="text-[9px] leading-none opacity-80">{done}/{total}</span>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1">
        <Stat label="Fez" value={counts.done} swatch="bg-accent" />
        <Stat label="Parcial" value={counts.partial} swatch="bg-gain" />
        <Stat label="Não fez" value={counts.missed} swatch="bg-loss" />
      </div>
      <p className="mt-2 text-xs text-muted">
        {pct === null ? 'Nenhum dia avaliado neste mês.' : `${pct}% de cumprimento`}
        {counts.pending > 0 && ` · ${counts.pending} pendente${counts.pending > 1 ? 's' : ''}`}
        {!selected && ' · contagem por hábito em cada dia'}
      </p>

      {!selected && perHabit.length > 0 && (
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">Vezes por hábito no mês</caption>
          <thead>
            <tr className="font-hud text-[11px] tracking-wider text-muted uppercase">
              <th className="py-1 text-left font-semibold">Hábito</th>
              <th className="w-12 text-right font-semibold">Fez</th>
              <th className="w-14 text-right font-semibold">Não fez</th>
              <th className="w-12 text-right font-semibold">%</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {perHabit.map(({ habit, days: d }) => {
              const c = countMarks(d.map((x) => x.mark))
              const r = rate(c)
              return (
                <tr key={habit.id}>
                  <td className="max-w-0 truncate py-1.5 pr-2">{icons.get(habit.specialtyId) ?? '🎯'} {habit.name}</td>
                  <td className="text-right font-hud text-base">{c.done}</td>
                  <td className="text-right font-hud text-base">
                    {c.missed}
                    {c.partial > 0 && <span className="text-xs text-muted"> +{c.partial}p</span>}
                  </td>
                  <td className="text-right font-hud text-base text-muted">{r === null ? '—' : `${r}%`}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Card>
  )
}
