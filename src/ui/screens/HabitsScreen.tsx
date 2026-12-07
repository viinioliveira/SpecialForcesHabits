import { useState, type FormEvent } from 'react'
import { Archive, Pencil, Plus } from 'lucide-react'
import { useAppData } from '../../db/useAppData'
import { archiveHabit, createHabit, saveSpecialty, setGoal, setStreakGoal, updateHabit } from '../../db/repo'
import { todayISO } from '../../domain/dates'
import { goalOn } from '../../domain/scoring'
import { MIN_STREAK_GOAL, STREAK_GOAL_PRESETS, streakGoalOn, streakReward } from '../../domain/streaks'
import type { Habit, HabitKind } from '../../domain/types'
import { findUnit, formatAmount, UNIT_GROUPS } from '../../domain/units'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Sheet } from '../components/Sheet'

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const NEW_SPECIALTY = '__new__'
const CUSTOM_UNIT = '__custom__'

const inputCls = 'w-full border border-line bg-surface-2 px-3 py-2.5 text-ink outline-none focus:border-accent'
const labelCls = 'mb-1 block font-hud text-xs tracking-[0.2em] text-muted uppercase'

export function describeGoal(h: Habit, today: string): string {
  if (h.kind === 'yesno') return 'Sim/Não'
  return `${formatAmount(goalOn(h, today))} ${h.unit ?? ''}`.trim() + '/dia'
}

function describeDays(days: number[]): string {
  if (days.length === 7) return 'todos os dias'
  return WEEKDAY_ORDER.filter((d) => days.includes(d))
    .map((d) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d])
    .join(' · ')
}

function HabitForm({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const data = useAppData()
  const today = todayISO()
  const [name, setName] = useState(habit?.name ?? '')
  const [specialtyId, setSpecialtyId] = useState(habit?.specialtyId ?? data?.specialties[0]?.id ?? '')
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? 'quantity')
  const initialUnit = habit?.unit?.trim() ?? ''
  const [unitChoice, setUnitChoice] = useState(
    initialUnit === '' ? 'min' : (findUnit(initialUnit)?.id ?? CUSTOM_UNIT),
  )
  const [customUnit, setCustomUnit] = useState(findUnit(initialUnit) ? '' : initialUnit)
  const unit = unitChoice === CUSTOM_UNIT ? customUnit : unitChoice
  const [goal, setGoalValue] = useState(habit && habit.kind === 'quantity' ? String(goalOn(habit, today)).replace('.', ',') : '')
  const [streakGoal, setStreakGoalValue] = useState(habit ? String(streakGoalOn(habit, today) || '') : '')
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? [0, 1, 2, 3, 4, 5, 6])
  const [newSpecName, setNewSpecName] = useState('')
  const [newSpecIcon, setNewSpecIcon] = useState('🎯')
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const goalNum = kind === 'yesno' ? 1 : Number(goal.replace(',', '.'))
    if (!name.trim()) return setError('Informe o nome do hábito')
    if (!(goalNum > 0)) return setError('Informe uma meta maior que zero')
    if (kind === 'quantity' && !unit.trim()) return setError('Informe a unidade de medida')
    if (weekdays.length === 0) return setError('Escolha pelo menos um dia da semana')
    const streakNum = streakGoal.trim() ? Math.floor(Number(streakGoal)) : 0
    if (!(streakNum === 0 || streakNum >= MIN_STREAK_GOAL))
      return setError(`Meta de ofensiva: deixe vazio ou use ${MIN_STREAK_GOAL} dias ou mais`)
    let specId = specialtyId || data?.specialties[0]?.id || ''
    if (specialtyId === NEW_SPECIALTY) {
      if (!newSpecName.trim()) return setError('Informe o nome da especialidade')
      specId = crypto.randomUUID()
      await saveSpecialty({ id: specId, name: newSpecName.trim(), icon: newSpecIcon || '🎯' })
    }
    const fields = { name: name.trim(), specialtyId: specId, unit: kind === 'quantity' ? unit.trim() : undefined, weekdays }
    if (habit) {
      await updateHabit(habit.id, fields)
      if (kind === 'quantity' && goalNum !== goalOn(habit, today)) await setGoal(habit.id, goalNum, today)
      if (streakNum !== streakGoalOn(habit, today)) await setStreakGoal(habit.id, streakNum, today)
    } else {
      await createHabit({ ...fields, kind, goal: goalNum, streakGoal: streakNum || undefined }, today)
    }
    onDone()
  }

  const toggleDay = (d: number) =>
    setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d]))

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="hf-name" className={labelCls}>Nome</label>
        <input id="hf-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div>
        <label htmlFor="hf-spec" className={labelCls}>Especialidade</label>
        <select id="hf-spec" className={inputCls} value={specialtyId} onChange={(e) => setSpecialtyId(e.target.value)}>
          {data?.specialties.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
          <option value={NEW_SPECIALTY}>+ Nova especialidade</option>
        </select>
        {specialtyId === NEW_SPECIALTY && (
          <div className="mt-2 flex gap-2">
            <input
              aria-label="Emoji da especialidade"
              className={`${inputCls} w-16 text-center`}
              value={newSpecIcon}
              onChange={(e) => setNewSpecIcon(e.target.value)}
            />
            <input
              aria-label="Nome da especialidade"
              placeholder="Ex.: Estudos"
              className={inputCls}
              value={newSpecName}
              onChange={(e) => setNewSpecName(e.target.value)}
            />
          </div>
        )}
      </div>

      <fieldset disabled={!!habit}>
        <legend className={labelCls}>Tipo</legend>
        <div className="grid grid-cols-2 gap-2">
          {([['quantity', 'Quantidade'], ['yesno', 'Sim/Não']] as const).map(([k, label]) => (
            <label
              key={k}
              className={`flex min-h-11 cursor-pointer items-center justify-center border font-hud text-sm font-semibold tracking-wider uppercase ${
                kind === k ? 'border-accent text-accent' : 'border-line text-muted'
              }`}
            >
              <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'quantity' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="hf-goal" className={labelCls}>Meta diária</label>
              <input
                id="hf-goal"
                inputMode="decimal"
                className={inputCls}
                value={goal}
                onChange={(e) => setGoalValue(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="hf-unit" className={labelCls}>Medida</label>
              <select id="hf-unit" className={inputCls} value={unitChoice} onChange={(e) => setUnitChoice(e.target.value)}>
                {UNIT_GROUPS.map((g) => (
                  <optgroup key={g.name} label={g.name}>
                    {g.units.map((u) => (
                      <option key={u.id} value={u.id}>{u.label}</option>
                    ))}
                  </optgroup>
                ))}
                <option value={CUSTOM_UNIT}>Outra…</option>
              </select>
            </div>
          </div>
          {unitChoice === CUSTOM_UNIT && (
            <input
              aria-label="Unidade personalizada"
              placeholder="Ex.: flexões, cigarros, km/h…"
              className={inputCls}
              value={customUnit}
              onChange={(e) => setCustomUnit(e.target.value)}
            />
          )}
        </div>
      )}

      <fieldset>
        <legend className={labelCls}>Dias da semana</legend>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_ORDER.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={weekdays.includes(d)}
              aria-label={['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][d]}
              onClick={() => toggleDay(d)}
              className={`min-h-11 font-hud font-bold ${
                weekdays.includes(d) ? 'bg-accent text-night' : 'bg-surface-2 text-muted'
              }`}
            >
              {WEEKDAYS[d]}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="hf-streak" className={labelCls}>Meta de ofensiva (dias seguidos)</label>
        <div className="grid grid-cols-6 gap-1">
          <input
            id="hf-streak"
            inputMode="numeric"
            placeholder="—"
            className={`${inputCls} text-center`}
            value={streakGoal}
            onChange={(e) => setStreakGoalValue(e.target.value.replace(/\D/g, ''))}
          />
          {STREAK_GOAL_PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={streakGoal === String(n)}
              onClick={() => setStreakGoalValue(streakGoal === String(n) ? '' : String(n))}
              className={`min-h-11 font-hud font-bold ${
                streakGoal === String(n) ? 'bg-gain text-night' : 'bg-surface-2 text-muted'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">
          {Number(streakGoal) >= MIN_STREAK_GOAL
            ? `🏆 A cada ${Number(streakGoal)} dias seguidos cumpridos: troféu + ${streakReward(Number(streakGoal))} pts de carreira.`
            : 'Opcional. Ao completar a sequência você ganha troféu e pontos de carreira.'}
        </p>
      </div>

      {error && <p className="text-sm text-loss">{error}</p>}

      <Button type="submit" variant="primary" className="w-full">Salvar</Button>
    </form>
  )
}

export function HabitsScreen() {
  const data = useAppData()
  const [editing, setEditing] = useState<Habit | 'new' | null>(null)
  const today = todayISO()
  if (!data) return null

  const active = data.habits.filter((h) => !h.archivedAt)
  const groups = data.specialties
    .map((s) => ({ s, habits: active.filter((h) => h.specialtyId === s.id) }))
    .filter((g) => g.habits.length > 0)

  const archive = async (h: Habit) => {
    if (window.confirm(`Arquivar "${h.name}"? O histórico e os pontos já ganhos ficam.`)) await archiveHabit(h.id, today)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Hábitos</h1>
        <Button variant="primary" aria-label="Novo hábito" onClick={() => setEditing('new')}>
          <Plus size={16} /> Novo
        </Button>
      </div>

      {groups.length === 0 && (
        <Card>
          <p className="text-center text-muted">Nenhum hábito cadastrado. Comece pelo botão Novo.</p>
        </Card>
      )}

      {groups.map(({ s, habits }) => (
        <Card key={s.id} title={`${s.icon} ${s.name}`}>
          <ul className="divide-y divide-line">
            {habits.map((h) => (
              <li key={h.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{h.name}</p>
                  <p className="text-xs text-muted">
                    <span className="text-gain">{describeGoal(h, today)}</span> · {describeDays(h.weekdays)}
                    {streakGoalOn(h, today) > 0 && <> · 🔥 meta {streakGoalOn(h, today)} dias</>}
                  </p>
                </div>
                <button type="button" aria-label={`Editar ${h.name}`} onClick={() => setEditing(h)} className="min-h-11 min-w-11 text-muted">
                  <Pencil size={18} className="mx-auto" />
                </button>
                <button type="button" aria-label={`Arquivar ${h.name}`} onClick={() => archive(h)} className="min-h-11 min-w-11 text-muted">
                  <Archive size={18} className="mx-auto" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Novo hábito' : 'Editar hábito'}>
        {editing !== null && (
          <HabitForm
            key={editing === 'new' ? 'new' : editing.id}
            habit={editing === 'new' ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Sheet>
    </div>
  )
}
