export type Slot = 'helmet' | 'vest' | 'camo' | 'boots' | 'gloves' | 'backpack'

export interface ShopItem {
  id: string
  slot: Slot
  name: string
  description: string
  minLevel: number
  price: number
}

export interface Loadout {
  /** Itens comprados (os gratuitos já vêm de fábrica e não precisam estar aqui). */
  owned: string[]
  equipped: Partial<Record<Slot, string>>
}

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'helmet', label: 'Capacete' },
  { id: 'vest', label: 'Colete' },
  { id: 'camo', label: 'Camuflagem' },
  { id: 'boots', label: 'Bota' },
  { id: 'gloves', label: 'Luvas' },
  { id: 'backpack', label: 'Mochila' },
]

const item = (slot: Slot, id: string, name: string, minLevel: number, price: number, description: string): ShopItem => ({
  id, slot, name, minLevel, price, description,
})

/** Catálogo em ordem de evolução. O primeiro de cada slot é gratuito e vem equipado. */
export const CATALOG: ShopItem[] = [
  item('helmet', 'helmet-cap', 'Boné de instrução', 0, 0, 'Padrão do recruta.'),
  item('helmet', 'helmet-steel', 'Capacete de aço', 2, 60, 'Proteção básica de combate.'),
  item('helmet', 'helmet-goggles', 'Capacete tático com óculos', 10, 250, 'Óculos balísticos âmbar.'),
  item('helmet', 'helmet-comms', 'Capacete com headset', 20, 500, 'Fone e microfone de rádio.'),
  item('helmet', 'helmet-nvg', 'Capacete com visão noturna', 30, 1000, 'Monóculo de visão noturna verde.'),
  item('helmet', 'helmet-quad', 'Visão noturna quádrupla', 45, 2000, 'Quatro tubos panorâmicos. Elite.'),

  item('vest', 'vest-none', 'Sem colete', 0, 0, 'Só a farda.'),
  item('vest', 'vest-light', 'Colete leve', 4, 100, 'Bolsos de munição no peito.'),
  item('vest', 'vest-plate', 'Colete balístico', 12, 300, 'Placas de proteção e porta-carregadores.'),
  item('vest', 'vest-radio', 'Colete com rádio e granadas', 22, 600, 'Rádio de ombro e granadas.'),
  item('vest', 'vest-blackops', 'Colete pesado black ops', 35, 1200, 'Blindagem pesada com gola.'),

  item('camo', 'camo-olive', 'Verde-oliva', 0, 0, 'Farda lisa de instrução.'),
  item('camo', 'camo-woodland', 'Woodland', 3, 80, 'Clássica de floresta.'),
  item('camo', 'camo-desert', 'Deserto', 8, 200, 'Tons de areia.'),
  item('camo', 'camo-urban', 'Urbana digital', 15, 400, 'Pixels em cinza.'),
  item('camo', 'camo-arctic', 'Ártica', 25, 800, 'Neve e gelo.'),
  item('camo', 'camo-night', 'Noturna black ops', 40, 1500, 'Preto com detalhes em verde.'),

  item('boots', 'boots-basic', 'Coturno de instrução', 0, 0, 'Preto e engraxado.'),
  item('boots', 'boots-jungle', 'Coturno de selva', 5, 80, 'Lona e couro.'),
  item('boots', 'boots-tactical', 'Bota tática', 15, 250, 'Leve, cor coiote.'),
  item('boots', 'boots-assault', 'Bota de assalto', 30, 700, 'Com caneleira reforçada.'),

  item('gloves', 'gloves-none', 'Sem luvas', 0, 0, 'Mãos livres.'),
  item('gloves', 'gloves-leather', 'Luvas de couro', 6, 70, 'Couro marrom.'),
  item('gloves', 'gloves-tactical', 'Luvas táticas', 18, 300, 'Nódulos protegidos.'),
  item('gloves', 'gloves-assault', 'Luvas de assalto', 33, 800, 'Com protetor de antebraço.'),

  item('backpack', 'pack-none', 'Sem mochila', 0, 0, 'Carga leve.'),
  item('backpack', 'pack-field', 'Mochila de campanha', 7, 120, 'Para longas marchas.'),
  item('backpack', 'pack-assault', 'Mochila de assalto', 16, 350, 'Compacta e reforçada.'),
  item('backpack', 'pack-radio', 'Mochila com rádio', 26, 700, 'Antena de longo alcance.'),
  item('backpack', 'pack-special', 'Mochila de operações especiais', 42, 1500, 'Paraquedas e antena. Elite.'),
]

const BY_ID = new Map(CATALOG.map((i) => [i.id, i]))

export const getItem = (id: string): ShopItem | undefined => BY_ID.get(id)

export const itemsFor = (slot: Slot): ShopItem[] => CATALOG.filter((i) => i.slot === slot)

export const EMPTY_LOADOUT: Loadout = { owned: [], equipped: {} }

export function isOwned(loadout: Loadout, id: string): boolean {
  const it = getItem(id)
  return !!it && (it.price === 0 || loadout.owned.includes(id))
}

/** Item equipado em cada slot (cai no gratuito se o salvo for inválido). */
export function equippedItems(loadout: Loadout): Record<Slot, ShopItem> {
  const out = {} as Record<Slot, ShopItem>
  for (const { id: slot } of SLOTS) {
    const chosen = loadout.equipped[slot]
    const it = chosen ? getItem(chosen) : undefined
    out[slot] = it && it.slot === slot && isOwned(loadout, it.id) ? it : itemsFor(slot)[0]
  }
  return out
}

/** Pontos já gastos na loja: soma dos preços dos itens comprados. */
export function spentPoints(loadout: Loadout): number {
  return [...new Set(loadout.owned)].reduce((s, id) => s + (getItem(id)?.price ?? 0), 0)
}

/**
 * Saldo da loja: pontos de carreira menos o que já foi gasto.
 * Gastar NÃO tira pontos da carreira, então a patente nunca cai por compras.
 */
export function shopBalance(careerPoints: number, loadout: Loadout): number {
  return Math.max(0, careerPoints - spentPoints(loadout))
}

export type ItemState = 'equipped' | 'owned' | 'buyable' | 'expensive' | 'locked'

export function itemState(it: ShopItem, loadout: Loadout, level: number, balance: number): ItemState {
  if (equippedItems(loadout)[it.slot].id === it.id) return 'equipped'
  if (isOwned(loadout, it.id)) return 'owned'
  if (level < it.minLevel) return 'locked'
  return balance >= it.price ? 'buyable' : 'expensive'
}

/** Itens liberados pelo nível, ainda não comprados e que o saldo já paga. */
export function affordableCount(loadout: Loadout, level: number, balance: number): number {
  return CATALOG.filter((i) => itemState(i, loadout, level, balance) === 'buyable').length
}

export class ShopError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ShopError'
  }
}

/** Compra e já equipa. Lança ShopError se o item não puder ser comprado. */
export function purchase(loadout: Loadout, id: string, level: number, careerPoints: number): Loadout {
  const it = getItem(id)
  if (!it) throw new ShopError('Item inexistente.')
  if (isOwned(loadout, id)) throw new ShopError('Você já tem este item.')
  if (level < it.minLevel) throw new ShopError(`Liberado no nível ${it.minLevel}.`)
  if (shopBalance(careerPoints, loadout) < it.price) throw new ShopError('Pontos insuficientes.')
  return { owned: [...loadout.owned, id], equipped: { ...loadout.equipped, [it.slot]: id } }
}

export function equip(loadout: Loadout, id: string): Loadout {
  const it = getItem(id)
  if (!it || !isOwned(loadout, id)) throw new ShopError('Compre o item antes de equipar.')
  return { ...loadout, equipped: { ...loadout.equipped, [it.slot]: id } }
}
