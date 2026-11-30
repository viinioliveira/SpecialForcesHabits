import { useMemo, useState } from 'react'
import { ChevronLeft, Coins, Lock } from 'lucide-react'
import { useAppData, useLoadout } from '../../db/useAppData'
import { buyItem, equipItem } from '../../db/repo'
import { computeCareer } from '../../domain/career'
import { todayISO } from '../../domain/dates'
import {
  equippedItems,
  getItem,
  itemsFor,
  itemState,
  shopBalance,
  SLOTS,
  type Loadout,
  type ShopItem,
  type Slot,
} from '../../domain/shop'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Soldier } from '../components/Soldier'

function gearOf(loadout: Loadout, tryOn?: ShopItem) {
  const eq = equippedItems(loadout)
  const gear = Object.fromEntries(SLOTS.map(({ id }) => [id, eq[id].id])) as Record<Slot, string>
  if (tryOn) gear[tryOn.slot] = tryOn.id
  return gear
}

export function BarracksScreen({ onBack }: { onBack?: () => void }) {
  const data = useAppData()
  const loadout = useLoadout()
  const today = todayISO()
  const career = useMemo(() => (data ? computeCareer(data, today) : null), [data, today])
  const [slot, setSlot] = useState<Slot>('helmet')
  const [tryOnId, setTryOnId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!career || !loadout) return null
  const balance = shopBalance(career.points, loadout)
  const tryOn = tryOnId ? getItem(tryOnId) : undefined
  const previewing = tryOn && itemState(tryOn, loadout, career.level, balance) !== 'equipped' ? tryOn : undefined

  const buy = async (it: ShopItem) => {
    if (!window.confirm(`Comprar "${it.name}" por ${it.price} pts? Sua patente não muda.`)) return
    try {
      setError(null)
      await buyItem(it.id, career.level, career.points)
      setTryOnId(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const wear = async (it: ShopItem) => {
    try {
      setError(null)
      await equipItem(it.id)
      setTryOnId(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Voltar" className="min-h-11 min-w-11 text-muted">
            <ChevronLeft className="mx-auto" />
          </button>
        )}
        <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Quartel</h1>
      </div>

      <Card highlight>
        <div className="flex items-center gap-4">
          <div
            className="grid shrink-0 place-items-center bg-surface-2 px-3 pt-3 pb-1"
            style={{
              backgroundImage:
                'linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
              backgroundPosition: 'center bottom',
            }}
          >
            <Soldier gear={gearOf(loadout, previewing)} height={192} label="Seu soldado" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="font-hud text-xs tracking-[0.2em] text-muted uppercase">Saldo</p>
              <p className="flex items-center gap-1.5 font-hud text-3xl font-bold text-gain" aria-label={`Saldo: ${balance} pontos`}>
                <Coins size={24} aria-hidden /> {balance}
              </p>
              <p className="text-xs text-muted">pts para gastar</p>
            </div>
            {previewing ? (
              <p className="border border-gain/50 bg-gain/10 p-2 text-xs text-gain">
                Provando: <span className="font-semibold">{previewing.name}</span>
              </p>
            ) : (
              <p className="text-xs text-muted">
                Toque num item para provar. Comprar usa seus pontos, mas <span className="text-ink">não tira sua patente</span>.
              </p>
            )}
          </div>
        </div>
      </Card>

      <div className="-mx-4 overflow-x-auto px-4" role="tablist" aria-label="Equipamento">
        <div className="flex gap-1">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={slot === s.id}
              onClick={() => setSlot(s.id)}
              className={`min-h-10 shrink-0 px-3 font-hud text-sm font-semibold tracking-wider uppercase ${
                slot === s.id ? 'bg-accent text-night' : 'bg-surface-2 text-muted'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="border border-loss/60 bg-loss/10 p-3 text-sm text-loss">{error}</p>}

      <ul className="space-y-2">
        {itemsFor(slot).map((it) => {
          const state = itemState(it, loadout, career.level, balance)
          const selected = tryOnId === it.id
          return (
            <li key={it.id}>
              <Card highlight={state === 'equipped' || selected}>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTryOnId(selected ? null : it.id)}
                    aria-label={`Provar ${it.name}`}
                    className={`grid size-16 shrink-0 place-items-center bg-surface-2 ${state === 'locked' ? 'opacity-40 grayscale' : ''}`}
                  >
                    <Soldier gear={gearOf(loadout, it)} height={60} idle={false} focus={it.slot} label={it.name} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{it.name}</p>
                    <p className="text-xs text-muted">{it.description}</p>
                    <p className="mt-0.5 font-hud text-xs text-muted uppercase">
                      {it.price === 0 ? 'De fábrica' : `Nível ${it.minLevel} · ${it.price} pts`}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {state === 'equipped' && <span className="font-hud text-xs font-bold tracking-wider text-accent uppercase">Equipado</span>}
                    {state === 'owned' && <Button aria-label={`Equipar ${it.name}`} onClick={() => wear(it)}>Equipar</Button>}
                    {state === 'buyable' && (
                      <Button variant="primary" className="px-3" aria-label={`Comprar ${it.name}`} onClick={() => buy(it)}>
                        <Coins size={16} aria-hidden />
                        {it.price}
                      </Button>
                    )}
                    {state === 'expensive' && (
                      <span className="block text-right font-hud text-xs text-muted uppercase">
                        faltam<br />
                        <span className="text-gain">{it.price - balance} pts</span>
                      </span>
                    )}
                    {state === 'locked' && (
                      <span className="flex items-center gap-1 font-hud text-xs text-muted uppercase" aria-label={`Bloqueado até o nível ${it.minLevel}`}>
                        <Lock size={14} aria-hidden /> Nv {it.minLevel}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
