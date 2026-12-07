/** Unidades de medida para hábitos de quantidade. `id` é o que fica salvo no hábito. */
export interface Unit {
  id: string
  label: string
  /** Incrementos rápidos na tela Hoje (o do meio também é o do botão de diminuir). */
  steps: [number, number, number]
}

export interface UnitGroup {
  name: string
  units: Unit[]
}

const DEFAULT_STEPS: Unit['steps'] = [1, 5, 10]

export const UNIT_GROUPS: UnitGroup[] = [
  {
    name: 'Tempo',
    units: [
      { id: 'min', label: 'Minutos (min)', steps: [1, 5, 10] },
      { id: 'h', label: 'Horas (h)', steps: [0.5, 1, 2] },
    ],
  },
  {
    name: 'Volume',
    units: [
      { id: 'L', label: 'Litros (L)', steps: [0.25, 0.5, 1] },
      { id: 'ml', label: 'Mililitros (ml)', steps: [50, 100, 250] },
      { id: 'copos', label: 'Copos', steps: [1, 2, 3] },
    ],
  },
  {
    name: 'Peso',
    units: [
      { id: 'kg', label: 'Quilos (kg)', steps: [0.1, 0.5, 1] },
      { id: 'g', label: 'Gramas (g)', steps: [10, 50, 100] },
    ],
  },
  {
    name: 'Distância',
    units: [
      { id: 'km', label: 'Quilômetros (km)', steps: [0.5, 1, 5] },
      { id: 'm', label: 'Metros (m)', steps: [100, 500, 1000] },
      { id: 'passos', label: 'Passos', steps: [500, 1000, 5000] },
    ],
  },
  {
    name: 'Leitura e estudo',
    units: [
      { id: 'páginas', label: 'Páginas', steps: [1, 5, 10] },
      { id: 'capítulos', label: 'Capítulos', steps: [1, 2, 5] },
      { id: 'aulas', label: 'Aulas', steps: [1, 2, 3] },
      { id: 'questões', label: 'Questões', steps: [1, 5, 10] },
      { id: 'palavras', label: 'Palavras', steps: [50, 100, 500] },
    ],
  },
  {
    name: 'Treino',
    units: [
      { id: 'repetições', label: 'Repetições', steps: [1, 5, 10] },
      { id: 'séries', label: 'Séries', steps: [1, 2, 3] },
      { id: 'kcal', label: 'Calorias (kcal)', steps: [50, 100, 500] },
    ],
  },
  {
    name: 'Contagem',
    units: [
      { id: 'vezes', label: 'Vezes', steps: [1, 2, 5] },
      { id: 'unidades', label: 'Unidades', steps: [1, 5, 10] },
      { id: 'porções', label: 'Porções', steps: [1, 2, 3] },
      { id: 'reais', label: 'Reais (R$)', steps: [1, 10, 50] },
    ],
  },
]

const BY_ID = new Map(UNIT_GROUPS.flatMap((g) => g.units).map((u) => [u.id.toLowerCase(), u]))

export function findUnit(id: string | undefined): Unit | undefined {
  return id ? BY_ID.get(id.trim().toLowerCase()) : undefined
}

export function unitSteps(id: string | undefined): Unit['steps'] {
  return findUnit(id)?.steps ?? DEFAULT_STEPS
}

/** Soma sem lixo de ponto flutuante (0,1 + 0,2 = 0,3). */
export function addAmount(a: number, b: number): number {
  return Math.max(0, Math.round((a + b) * 1000) / 1000)
}

export function formatAmount(n: number): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
}
