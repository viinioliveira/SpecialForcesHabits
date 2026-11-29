# App de Hábitos com Patentes e Brevês — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA pessoal, offline, para registrar hábitos diários e progredir em patentes (estrutura Battlefield 3) e brevês por especialidade.

**Architecture:** React + Vite PWA. Dados só no aparelho (IndexedDB via Dexie). O banco guarda apenas fatos (especialidades, hábitos, registros, licenças); pontos, patente e brevês são derivados por funções puras em `src/domain/` que reprocessam o histórico. UI em telas por aba, sem router.

**Tech Stack:** React 18 + TypeScript, Vite, vite-plugin-pwa, Tailwind CSS v4 (`@tailwindcss/vite`), Dexie + dexie-react-hooks, date-fns, zod, motion, lucide-react, @fontsource/rajdhani + @fontsource/inter, Vitest + @testing-library/react + fake-indexeddb + jsdom.

**Spec:** `docs/superpowers/specs/2026-11-29-app-habitos-patentes-design.md`

## Global Constraints

- Nenhuma chamada de rede em runtime: sem APIs, sem CDN, sem analytics. Fontes e ícones empacotados.
- Datas são `ISODate` (`'YYYY-MM-DD'`) no **fuso local** do aparelho. Nunca usar `toISOString()` para derivar a data do dia.
- Semana = segunda a domingo. Weekday usa a convenção do JS: 0 = domingo … 6 = sábado.
- Janela de edição: hoje, ontem e anteontem. Fora disso o dia está **fechado**.
- Identificadores de código em inglês; textos da UI em pt-BR; nomes das patentes em inglês (como no BF3).
- Paleta: fundo `#0A0B0D`, superfícies `#14161A` / `#1C1F24`, borda `#2A2E35`, acento `#8FA65A`, ganho `#E0A33A`, penalidade `#D9534F`. Títulos/números em Rajdhani, texto em Inter.
- Nenhuma arte, logo ou ícone do Battlefield; insígnias desenhadas do zero em SVG.
- Toque mínimo 44px; respeitar safe areas do iPhone (`env(safe-area-inset-*)`).

## Review Focus

1. **Virada do dia no fuso do Brasil:** às 22h em UTC−3, `toISOString()` já dá o dia seguinte. `todayISO()` deve retornar a data local → teste em Task 2.
2. **Meta alterada no meio do histórico:** dias anteriores à mudança continuam avaliados pela meta antiga → teste em Task 4.
3. **Importar arquivo inválido ou de outra versão:** deve falhar sem apagar nada dos dados atuais → teste em Task 7.
4. **Hábito criado no meio da semana ou arquivado:** não é avaliado antes de `createdAt` nem a partir de `archivedAt`, e não impede a "semana perfeita" nesses dias → teste em Task 4.
5. **Registro em dia fechado / 21ª licença do ano:** rejeitados pelo repositório com erro específico, e a UI mostra a mensagem → teste em Task 7.

---

## File Structure

```
index.html
vite.config.ts                 # react, tailwind, pwa, vitest config
src/main.tsx                   # bootstrap, storage.persist()
src/App.tsx                    # shell + abas
src/styles.css                 # tailwind + @theme tokens + fontes
src/domain/types.ts            # tipos de dados
src/domain/dates.ts            # utilidades de data local
src/domain/ranks.ts            # tabela de patentes e pontos mínimos
src/domain/scoring.ts          # resultado diário por hábito e por dia
src/domain/career.ts           # replay cronológico: pontos + nível
src/domain/specialist.ts       # pontos de especialista e brevês
src/db/db.ts                   # schema Dexie
src/db/repo.ts                 # operações de escrita com regras
src/db/backup.ts               # exportar/importar JSON
src/db/useAppData.ts           # hook reativo (useLiveQuery)
src/ui/components/*.tsx        # Card, ProgressBar, Button, Sheet, RankInsignia, BadgeIcon
src/ui/screens/TodayScreen.tsx
src/ui/screens/HabitsScreen.tsx
src/ui/screens/CareerScreen.tsx
src/ui/screens/BadgesScreen.tsx
src/ui/screens/SettingsScreen.tsx
src/ui/PromotionOverlay.tsx
public/icon.svg                # ícone do app (gera PNGs)
README.md                      # rodar, instalar no iPhone, deploy
```

Testes ficam ao lado do arquivo: `src/domain/ranks.test.ts` etc.

---

### Task 1: Projeto base, tema e testes funcionando

**Files:**
- Create: `package.json`, `vite.config.ts`, `index.html`, `tsconfig*.json`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/setupTests.ts`, `.gitignore`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm test` (= `vitest run`); tokens Tailwind `bg-base`, `bg-surface`, `bg-surface-2`, `border-line`, `text-accent`, `text-gain`, `text-loss`, `font-hud`, `font-body`.

- [ ] **Step 1:** `git init`. Criar o projeto com `npm create vite@latest tmp-vite -- --template react-ts`, mover o conteúdo de `tmp-vite/` para a raiz e apagar `tmp-vite/`.
- [ ] **Step 2:** Instalar dependências do Tech Stack (runtime e dev).
- [ ] **Step 3:** Configurar `vite.config.ts` com `react()`, `tailwindcss()`, `VitePWA({ registerType: 'autoUpdate' })` (manifest completo na Task 12) e bloco `test: { environment: 'jsdom', setupFiles: 'src/setupTests.ts' }`. `setupTests.ts` importa `@testing-library/jest-dom/vitest` e `fake-indexeddb/auto`.
- [ ] **Step 4:** `styles.css`: `@import "tailwindcss";`, imports das fontes `@fontsource/rajdhani/600.css`, `/700.css`, `@fontsource/inter/400.css`, `/600.css`, e `@theme` com as cores e fontes das Global Constraints. `body` com `bg-base`, texto `#E6E8EB`, padding de safe area.
- [ ] **Step 5: Teste que falha** — `src/App.test.tsx`:

```tsx
test('renderiza a barra de navegação com as abas', () => {
  render(<App />)
  for (const label of ['Hoje', 'Carreira', 'Brevês', 'Hábitos', 'Ajustes'])
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
})
```

- [ ] **Step 6:** `npm test` → FAIL.
- [ ] **Step 7:** `App.tsx` com estado `tab: 'today'|'career'|'badges'|'habits'|'settings'`, barra inferior fixa com ícones lucide e rótulos; cada aba mostra um placeholder com o nome.
- [ ] **Step 8:** `npm test` → PASS; `npm run build` sem erros.
- [ ] **Step 9:** Commit `chore: scaffold PWA com tema tático e vitest`.

---

### Task 2: Tipos e utilidades de data

**Files:**
- Create: `src/domain/types.ts`, `src/domain/dates.ts`
- Test: `src/domain/dates.test.ts`

**Interfaces:**
- Produces (`types.ts`):

```ts
export type ISODate = string
export interface Specialty { id: string; name: string; icon: string }
export interface GoalVersion { validFrom: ISODate; value: number }
export type HabitKind = 'quantity' | 'yesno'
export interface Habit {
  id: string; name: string; specialtyId: string; kind: HabitKind
  unit?: string; weekdays: number[]; goals: GoalVersion[]
  createdAt: ISODate; archivedAt?: ISODate
}
export interface Entry { habitId: string; date: ISODate; value: number } // yesno: 1 = Sim, 0 = Não
export interface Leave { date: ISODate }
export interface AppData { specialties: Specialty[]; habits: Habit[]; entries: Entry[]; leaves: Leave[] }
```

- Produces (`dates.ts`): `todayISO(now?: Date): ISODate`, `addDays(d: ISODate, n: number): ISODate`, `weekday(d: ISODate): number`, `weekStart(d: ISODate): ISODate` (segunda), `isEditable(d: ISODate, today: ISODate): boolean`, `isClosed(d: ISODate, today: ISODate): boolean` (= `d < addDays(today, -2)`), `eachDay(from: ISODate, to: ISODate): ISODate[]` (inclusivo).

- [ ] **Step 1: Testes que falham**

```ts
test('todayISO usa a data local, não UTC', () => {
  expect(todayISO(new Date(2026, 10, 29, 23, 30))).toBe('2026-11-29')
})
test('weekStart volta para segunda', () => {
  expect(weekStart('2026-11-29')).toBe('2026-11-23') // domingo → segunda anterior
  expect(weekStart('2026-11-23')).toBe('2026-11-23')
})
test('janela de edição de 2 dias', () => {
  expect(isEditable('2026-11-27', '2026-11-29')).toBe(true)
  expect(isEditable('2026-11-26', '2026-11-29')).toBe(false)
  expect(isEditable('2026-11-30', '2026-11-29')).toBe(false)
  expect(isClosed('2026-11-26', '2026-11-29')).toBe(true)
  expect(isClosed('2026-11-27', '2026-11-29')).toBe(false)
})
test('addDays atravessa mês e ano', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})
```

- [ ] **Step 2:** `npx vitest run src/domain/dates.test.ts` → FAIL.
- [ ] **Step 3:** Implementar com date-fns (`format(d, 'yyyy-MM-dd')`, `parseISO`, `startOfWeek(..., { weekStartsOn: 1 })`). Comparação de `ISODate` por string é válida.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(domain): tipos e datas locais`.

---

### Task 3: Tabela de patentes

**Files:**
- Create: `src/domain/ranks.ts`
- Test: `src/domain/ranks.test.ts`

**Interfaces:**
- Produces:
  - `MAX_LEVEL = 145` (0–45 patentes + 100 estrelas)
  - `minPointsForLevel(level: number): number` — `level <= 45 ? 3*level² + 40*level : 7875 + 500*(level - 45)`
  - `levelForPoints(points: number): number` — maior nível cujo mínimo ≤ pontos, limitado a `MAX_LEVEL`
  - `rankInfo(level: number): { level: number; name: string; short: string; group: RankGroup; sub: 0|1|2|3; serviceStars: number }`
  - `type RankGroup = 'recruit'|'pfc'|'lcpl'|'cpl'|'sgt'|'ssgt'|'gysgt'|'msgt'|'1stsgt'|'mgysgt'|'sgtmaj'|'2ndlt'|'capt'|'maj'|'ltcol'|'col'`
- Nomes exatos: tabela da seção 5.3 do spec. Subníveis exibidos como `"Sergeant II"`; estrelas como `"Colonel ★12"`.

- [ ] **Step 1: Testes que falham**

```ts
test('pontos mínimos seguem a fórmula', () => {
  expect(minPointsForLevel(0)).toBe(0)
  expect(minPointsForLevel(1)).toBe(43)
  expect(minPointsForLevel(5)).toBe(275)
  expect(minPointsForLevel(13)).toBe(1027)
  expect(minPointsForLevel(45)).toBe(7875)
  expect(minPointsForLevel(46)).toBe(8375)
})
test('levelForPoints', () => {
  expect(levelForPoints(42)).toBe(0)
  expect(levelForPoints(43)).toBe(1)
  expect(levelForPoints(1_000_000)).toBe(145)
})
test('nomes', () => {
  expect(rankInfo(0).name).toBe('Recruit')
  expect(rankInfo(2).name).toBe('Private First Class I')
  expect(rankInfo(15).name).toBe('Sergeant II')
  expect(rankInfo(41).name).toBe('Second Lieutenant')
  expect(rankInfo(45).name).toBe('Colonel')
  expect(rankInfo(57)).toMatchObject({ name: 'Colonel ★12', serviceStars: 12, group: 'col' })
})
```

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar com um array dos 11 grupos com subníveis (níveis 1–40, 4 por grupo) + os 5 oficiais (41–45).
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(domain): patentes estilo BF3`.

---

### Task 4: Pontuação diária

**Files:**
- Create: `src/domain/scoring.ts`
- Test: `src/domain/scoring.test.ts`

**Interfaces:**
- Consumes: `types.ts`, `dates.ts`.
- Produces:
  - `goalOn(habit: Habit, date: ISODate): number` — meta da versão com maior `validFrom ≤ date` (se nenhuma, a primeira)
  - `isActiveOn(habit: Habit, date: ISODate): boolean` — `createdAt ≤ date`, sem `archivedAt` ou `date < archivedAt`, e `weekdays` inclui o dia
  - `type HabitStatus = 'met'|'partial'|'missed'`
  - `habitResult(habit: Habit, date: ISODate, value: number | undefined): { status: HabitStatus; ratio: number; merit: 2 | 0 | -2 }` — quantity: ratio = valor/meta, ≥1 met, ≥0.5 partial, senão missed; yesno: 1 = met, resto missed
  - `dayScore(data: AppData, date: ISODate, today: ISODate): { merit: number; perfect: boolean; onLeave: boolean; results: { habitId: string; status: HabitStatus; merit: number }[] }`

Regras do `dayScore`:
- Dia em licença → `merit 0`, `perfect false`, `onLeave true`, `results` vazio.
- Sem hábitos ativos → `merit 0`, `perfect false`.
- `perfect` = todos os ativos `met`; soma +3.
- Dia **não fechado** (`!isClosed`): só contam méritos positivos (partial/missed viram 0). Assim hoje nunca fica negativo.

- [ ] **Step 1: Testes que falham** (fixtures `exercise` quantity 30 min seg–sex criado em `2026-11-01`, `ateWell` yesno todos os dias)

```ts
test('meta cumprida, parcial e perdida', () => {
  expect(habitResult(exercise, '2026-11-02', 30).merit).toBe(2)
  expect(habitResult(exercise, '2026-11-02', 15).merit).toBe(0)
  expect(habitResult(exercise, '2026-11-02', 14).merit).toBe(-2)
  expect(habitResult(exercise, '2026-11-02', undefined).merit).toBe(-2)
  expect(habitResult(ateWell, '2026-11-02', 0).merit).toBe(-2)
})
test('mudança de meta não afeta dias anteriores', () => {
  const h = { ...exercise, goals: [{ validFrom: '2026-11-01', value: 30 }, { validFrom: '2026-11-10', value: 60 }] }
  expect(goalOn(h, '2026-11-09')).toBe(30)
  expect(goalOn(h, '2026-11-10')).toBe(60)
})
test('dia perfeito ganha +3', () => {
  // seg 2026-11-02, ambos cumpridos, dia fechado
  expect(dayScore(data, '2026-11-02', '2026-11-29')).toMatchObject({ merit: 7, perfect: true })
})
test('dia aberto não tem penalidade', () => {
  // hoje 2026-11-29 (domingo): exercício inativo, ateWell sem registro
  expect(dayScore(data, '2026-11-29', '2026-11-29').merit).toBe(0)
})
test('hábito não é avaliado antes de criado nem depois de arquivado', () => {
  expect(isActiveOn({ ...exercise, createdAt: '2026-11-04' }, '2026-11-03')).toBe(false)
  expect(isActiveOn({ ...exercise, archivedAt: '2026-11-04' }, '2026-11-04')).toBe(false)
})
test('licença zera o dia', () => {
  expect(dayScore({ ...data, leaves: [{ date: '2026-11-03' }] }, '2026-11-03', '2026-11-29'))
    .toMatchObject({ merit: 0, onLeave: true })
})
```

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar. Indexar `entries` por `habitId|date` (um `Map`) dentro do `dayScore`; otimização maior fica para a Task 5.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(domain): pontuação diária`.

---

### Task 5: Carreira (replay de pontos e nível)

**Files:**
- Create: `src/domain/career.ts`
- Test: `src/domain/career.test.ts`

**Interfaces:**
- Consumes: `dayScore`, `levelForPoints`, `minPointsForLevel`, `weekStart`, `eachDay`, `isClosed`.
- Produces:
  - `computeCareer(data: AppData, today: ISODate): Career`
  - `interface Career { points: number; level: number; weeks: WeekSummary[] }`
  - `interface WeekSummary { start: ISODate; merit: number; perfect: boolean; closed: boolean; levelAtEnd: number }`

Algoritmo (não determinado pelos testes, por isso descrito):

```
start = menor createdAt dos hábitos (sem hábitos → points 0, level 0, weeks [])
points = 0; level = 0
para cada semana de weekStart(start) até weekStart(today):
  para cada dia da semana com dia ≤ today e dia ≥ start:
    points = max(0, points + dayScore(dia).merit)
    enquanto level < MAX_LEVEL e points ≥ minPointsForLevel(level+1): level++   // promoção imediata
  semanaPerfeita = todos os 7 dias fechados-ou-não estão perfect OU em licença OU sem hábitos ativos,
                   com pelo menos 1 dia perfect, e o domingo ≤ today
  se semanaPerfeita: points += 10 e reaplicar a promoção
  closed = isClosed(domingo, today)
  se closed e levelForPoints(points) < level: level--                          // no máximo 1 por semana
```

- [ ] **Step 1: Testes que falham**

```ts
test('soma de semanas perfeitas com bônus', () => {
  // 1 hábito yesno diário, 7 dias "Sim", semana fechada: 7×(2+3) + 10 = 45
  expect(computeCareer(perfectWeekData, '2026-11-29').points).toBe(45)
})
test('pontos nunca ficam negativos', () => {
  expect(computeCareer(allMissedData, '2026-11-29').points).toBe(0)
})
test('rebaixamento de no máximo 1 nível por semana', () => {
  // dados que levam ao nível 5 e depois uma semana de falhas que cairia para nível 2
  const c = computeCareer(fallData, '2026-11-29')
  expect(c.weeks.at(-2)!.levelAtEnd).toBe(5)
  expect(c.weeks.at(-1)!.levelAtEnd).toBe(4)
})
test('semana não fechada não rebaixa', () => {
  // mesma queda, mas hoje é a terça seguinte ao domingo (domingo ainda na janela)
  expect(computeCareer(fallData, '2026-12-01').level).toBe(5)
})
```

Construir as fixtures com um helper de teste `buildData({ habits, entriesByDay })` no próprio arquivo de teste.

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar conforme o algoritmo.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(domain): carreira com promoção e rebaixamento`.

---

### Task 6: Pontos de especialista e brevês

**Files:**
- Create: `src/domain/specialist.ts`
- Test: `src/domain/specialist.test.ts`

**Interfaces:**
- Consumes: `goalOn`, `isActiveOn`, `eachDay`, `isClosed`.
- Produces:
  - `type BadgeTier = 'none'|'basic'|'advanced'|'master'`
  - `BADGE_THRESHOLDS = { basic: 30, advanced: 100, master: 250 }`
  - `tierFor(points: number): BadgeTier`
  - `computeSpecialist(data: AppData, today: ISODate): { specialtyId: string; points: number; tier: BadgeTier; nextAt: number | null }[]` — uma linha por especialidade, inclusive com 0

Regras:
- Quantity, dia ativo e sem licença: `min(5, floor((valor − meta) / meta × 10))` se valor > meta, senão 0. Dias inativos não rendem PE (chamada minha: a tela Hoje só mostra hábitos ativos).
- Yesno: percorrer dias ativos em ordem; "Sim" incrementa a sequência, e a cada múltiplo de 7 rende +5; "Não" ou sem registro em dia **fechado** zera; licença e dias abertos sem registro não zeram nem contam.
- Brevês nunca são perdidos: PE só somam.

- [ ] **Step 1: Testes que falham**

```ts
test('excedente de quantidade com teto', () => {
  expect(points(exercise30, 45)).toBe(5)
  expect(points(exercise150, 180)).toBe(2)
  expect(points(exercise30, 300)).toBe(5)
  expect(points(exercise30, 30)).toBe(0)
})
test('sequência de sim/não a cada 7 dias', () => {
  expect(specialtyPoints(yesDays(14))).toBe(10)
  expect(specialtyPoints(yesDays(6))).toBe(0)
  expect(specialtyPoints(yesThenNoThenYes(5, 1, 7))).toBe(5)
})
test('licença não quebra a sequência', () => {
  expect(specialtyPoints(yesDaysWithLeaveInMiddle(7))).toBe(5)
})
test('níveis de brevê', () => {
  expect(tierFor(29)).toBe('none'); expect(tierFor(30)).toBe('basic')
  expect(tierFor(100)).toBe('advanced'); expect(tierFor(250)).toBe('master')
})
```

(`points`/`specialtyPoints`/`yesDays…` são helpers do arquivo de teste que montam `AppData` e chamam `computeSpecialist`.)

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(domain): pontos de especialista e brevês`.

---

### Task 7: Banco local, regras de escrita e backup

**Files:**
- Create: `src/db/db.ts`, `src/db/repo.ts`, `src/db/backup.ts`, `src/db/useAppData.ts`
- Test: `src/db/repo.test.ts`, `src/db/backup.test.ts`

**Interfaces:**
- Consumes: `types.ts`, `isEditable`, `todayISO`.
- Produces:
  - `db.ts`: Dexie `db` com tabelas `specialties: 'id'`, `habits: 'id'`, `entries: '[habitId+date], date'`, `leaves: 'date'`, `meta: 'key'`; `seedIfEmpty(): Promise<void>` (especialidades padrão: Atividade Física 🏃, Leitura 📖, Alimentação 🥗, Sono 🌙, Hidratação 💧, Mente 🧠)
  - `repo.ts`:
    - `class EditWindowError extends Error`, `class LeaveLimitError extends Error`
    - `saveSpecialty(s: Specialty): Promise<void>`
    - `createHabit(input: Omit<Habit,'id'|'goals'|'createdAt'|'archivedAt'> & { goal: number }, today: ISODate): Promise<string>`
    - `updateHabit(id: string, patch: Partial<Pick<Habit,'name'|'specialtyId'|'unit'|'weekdays'>>): Promise<void>`
    - `setGoal(id: string, value: number, today: ISODate): Promise<void>` — substitui a versão se `validFrom === today`, senão adiciona
    - `archiveHabit(id: string, today: ISODate): Promise<void>`
    - `setEntry(habitId: string, date: ISODate, value: number, today: ISODate): Promise<void>` — lança `EditWindowError` fora da janela; valor 0 em quantity apaga o registro
    - `addLeave(date: ISODate, today: ISODate): Promise<void>` — lança `LeaveLimitError` se já houver 20 licenças no ano de `date`; aceita datas futuras e da janela, lança `EditWindowError` para dias fechados
    - `removeLeave(date: ISODate, today: ISODate): Promise<void>` — mesma restrição de janela
    - `getMeta<T>(key: 'lastBackup'|'lastSeenLevel'): Promise<T | undefined>`, `setMeta(key, value): Promise<void>`
  - `backup.ts`: `exportBackup(): Promise<string>` (JSON `{ schemaVersion: 1, exportedAt, data: AppData }`, grava `lastBackup`), `importBackup(json: string): Promise<void>` — valida com zod **antes** de tocar no banco; troca tudo numa única transação Dexie; lança `InvalidBackupError`
  - `useAppData.ts`: `useAppData(): AppData | undefined` via `useLiveQuery`

- [ ] **Step 1: Testes que falham** (`repo.test.ts`; `beforeEach` limpa as tabelas)

```ts
test('registro fora da janela é rejeitado', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await expect(setEntry(id, '2026-11-26', 30, '2026-11-29')).rejects.toBeInstanceOf(EditWindowError)
  await setEntry(id, '2026-11-27', 30, '2026-11-29')
  expect(await db.entries.get([id, '2026-11-27'])).toMatchObject({ value: 30 })
})
test('21ª licença no ano é rejeitada', async () => {
  for (let i = 0; i < 20; i++) await addLeave(addDays('2026-12-01', i), '2026-11-29')
  await expect(addLeave('2026-12-25', '2026-11-29')).rejects.toBeInstanceOf(LeaveLimitError)
})
test('setGoal cria nova vigência', async () => {
  const id = await createHabit(exerciseInput, '2026-11-01')
  await setGoal(id, 45, '2026-11-29')
  expect((await db.habits.get(id))!.goals).toEqual([
    { validFrom: '2026-11-01', value: 30 }, { validFrom: '2026-11-29', value: 45 }])
})
```

`backup.test.ts`:

```ts
test('exportar e importar preserva os dados', async () => {
  const json = await exportBackup(); await db.entries.clear()
  await importBackup(json)
  expect(await db.entries.count()).toBe(originalCount)
})
test('arquivo inválido não apaga nada', async () => {
  await expect(importBackup('{"schemaVersion":2}')).rejects.toBeInstanceOf(InvalidBackupError)
  await expect(importBackup('não é json')).rejects.toBeInstanceOf(InvalidBackupError)
  expect(await db.habits.count()).toBe(originalHabits)
})
```

- [ ] **Step 2:** `npx vitest run src/db` → FAIL.
- [ ] **Step 3:** Implementar. IDs com `crypto.randomUUID()`.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(db): armazenamento local, regras e backup`.

---

### Task 8: Componentes visuais e insígnias

**Files:**
- Create: `src/ui/components/Card.tsx`, `ProgressBar.tsx`, `Button.tsx`, `Sheet.tsx`, `RankInsignia.tsx`, `BadgeIcon.tsx`
- Test: `src/ui/components/RankInsignia.test.tsx`

**Interfaces:**
- Consumes: `rankInfo`, `BadgeTier`.
- Produces:
  - `<Card title?: string>` — superfície `bg-surface`, borda `border-line`, canto superior direito cortado (`clip-path`), cabeçalho em `font-hud` caixa-alta
  - `<ProgressBar value: number max: number tone?: 'accent'|'gain'|'loss'>` — barra de 4px
  - `<Button variant: 'primary'|'ghost'|'danger'>` — altura mínima 44px
  - `<Sheet open onClose title>` — painel inferior com animação `motion`
  - `<RankInsignia level: number size?: number>` — SVG: divisas (1–3) por grupo de praça, estrelas pequenas para subnível I–III, barras para oficiais, estrelas de serviço como número sob a insígnia; `aria-label` = `rankInfo(level).name`
  - `<BadgeIcon tier: BadgeTier icon: string>` — moldura bronze/prata/ouro estilo asa; `none` em cinza

- [ ] **Step 1: Teste que falha**

```tsx
test('insígnia expõe o nome da patente', () => {
  render(<RankInsignia level={15} />)
  expect(screen.getByRole('img', { name: 'Sergeant II' })).toBeInTheDocument()
})
```

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar os componentes. As insígnias são geométricas e originais (`<path>` de divisas em V, `<rect>` para barras, `<polygon>` para estrelas), cor `#C9CDD3` com detalhe em `#8FA65A`.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(ui): componentes táticos e insígnias SVG`.

---

### Task 9: Tela Hoje

**Files:**
- Create: `src/ui/screens/TodayScreen.tsx`
- Modify: `src/App.tsx` (aba `today` usa a tela; `main.tsx` chama `seedIfEmpty()`)
- Test: `src/ui/screens/TodayScreen.test.tsx`

**Interfaces:**
- Consumes: `useAppData`, `computeCareer`, `rankInfo`, `minPointsForLevel`, `dayScore`, `isActiveOn`, `goalOn`, `setEntry`, `todayISO`, `addDays`, componentes da Task 8.

Conteúdo (esboço da seção 7 do spec):
- Topo: `RankInsignia`, nome da patente, pontos totais, `ProgressBar` até `minPointsForLevel(level+1)` com o texto "faltam N".
- Seletor de dia: Hoje · Ontem · Anteontem.
- Lista dos hábitos ativos no dia: quantity com valor/meta, botões `+1`, `+5`, `+10` e toque no número abre campo numérico; yesno com botões **Sim**/**Não**. Hábito cumprido ganha borda `accent` e ✓.
- Rodapé do cartão: pontos do dia (`dayScore.merit`) em `text-gain`.
- Estado vazio: "Nenhum hábito ativo hoje" + botão para a aba Hábitos.

- [ ] **Step 1: Teste que falha**

```tsx
test('tocar +5 registra minutos do dia', async () => {
  await createHabit(exerciseInput /* todos os dias, meta 30 */, todayISO())
  render(<TodayScreen />)
  await userEvent.click(await screen.findByRole('button', { name: '+5 Exercício' }))
  expect(await screen.findByText('5/30 min')).toBeInTheDocument()
})
test('Sim marca hábito cumprido', async () => {
  await createHabit(ateWellInput, todayISO())
  render(<TodayScreen />)
  await userEvent.click(await screen.findByRole('button', { name: 'Sim Comi bem hoje' }))
  expect(await screen.findByLabelText('Comi bem hoje cumprido')).toBeInTheDocument()
})
```

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar → PASS; abrir `npm run dev` no navegador em modo iPhone e conferir o layout.
- [ ] **Step 5:** Commit `feat(ui): tela Hoje`.

---

### Task 10: Tela Hábitos

**Files:**
- Create: `src/ui/screens/HabitsScreen.tsx`
- Modify: `src/App.tsx`
- Test: `src/ui/screens/HabitsScreen.test.tsx`

**Interfaces:**
- Consumes: `useAppData`, `createHabit`, `updateHabit`, `setGoal`, `archiveHabit`, `saveSpecialty`, `goalOn`, `Sheet`.

Conteúdo: lista agrupada por especialidade; botão "Novo hábito" abre `Sheet` com nome, especialidade (ou criar nova com nome + emoji), tipo (Quantidade / Sim-Não), unidade e meta diária (só quantidade), dias da semana (7 chips, todos marcados por padrão). Editar abre o mesmo formulário; mudar a meta chama `setGoal`. "Arquivar" pede confirmação.

- [ ] **Step 1: Teste que falha**

```tsx
test('cria hábito de quantidade', async () => {
  render(<HabitsScreen />)
  await userEvent.click(screen.getByRole('button', { name: 'Novo hábito' }))
  await userEvent.type(screen.getByLabelText('Nome'), 'Leitura')
  await userEvent.selectOptions(screen.getByLabelText('Especialidade'), 'Leitura')
  await userEvent.type(screen.getByLabelText('Unidade'), 'páginas')
  await userEvent.type(screen.getByLabelText('Meta diária'), '10')
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('10 páginas/dia')).toBeInTheDocument()
})
test('meta inválida não salva', async () => {
  // meta vazia ou 0 em quantidade → mensagem "Informe uma meta maior que zero"
})
```

(Escrever o segundo teste por completo seguindo o primeiro, com a mensagem exata acima.)

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(ui): cadastro de hábitos`.

---

### Task 11: Carreira, Brevês e animação de promoção

**Files:**
- Create: `src/ui/screens/CareerScreen.tsx`, `src/ui/screens/BadgesScreen.tsx`, `src/ui/PromotionOverlay.tsx`
- Modify: `src/App.tsx`
- Test: `src/ui/PromotionOverlay.test.tsx`

**Interfaces:**
- Consumes: `computeCareer`, `computeSpecialist`, `rankInfo`, `minPointsForLevel`, `MAX_LEVEL`, `BADGE_THRESHOLDS`, `getMeta`/`setMeta('lastSeenLevel')`, componentes.

Conteúdo:
- **Carreira:** insígnia grande, nome, pontos, progresso; últimas 12 semanas (barra por semana, verde positiva, vermelha negativa, ★ na semana perfeita); lista rolável de todas as patentes com a atual destacada e as futuras esmaecidas.
- **Brevês:** grade de cartões por especialidade com `BadgeIcon`, nível, PE e progresso até o próximo.
- **PromotionOverlay:** montado no `App`. Compara `computeCareer(...).level` com `lastSeenLevel`: se maior, mostra tela cheia preta com a insígnia, "PROMOTED" e o novo nome (animação `motion` ~1,5 s); se menor, mostra "DEMOTED" em `text-loss`. Ao fechar, grava `lastSeenLevel`. Sem `lastSeenLevel` gravado: grava o atual sem mostrar nada.

- [ ] **Step 1: Teste que falha**

```tsx
test('mostra promoção quando o nível sobe', async () => {
  await setMeta('lastSeenLevel', 0)
  render(<PromotionOverlay level={1} />)
  expect(await screen.findByText('PROMOTED')).toBeInTheDocument()
  expect(screen.getByText('Private First Class')).toBeInTheDocument()
})
test('primeira abertura não mostra nada', async () => {
  render(<PromotionOverlay level={3} />)
  await waitFor(async () => expect(await getMeta('lastSeenLevel')).toBe(3))
  expect(screen.queryByText('PROMOTED')).not.toBeInTheDocument()
})
```

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar as três peças.
- [ ] **Step 4:** Rodar → PASS.
- [ ] **Step 5:** Commit `feat(ui): carreira, brevês e promoção`.

---

### Task 12: Ajustes, PWA instalável e README

**Files:**
- Create: `src/ui/screens/SettingsScreen.tsx`, `public/icon.svg`, `README.md`
- Modify: `src/App.tsx`, `src/main.tsx`, `vite.config.ts`, `index.html`
- Test: `src/ui/screens/SettingsScreen.test.tsx`

**Interfaces:**
- Consumes: `exportBackup`, `importBackup`, `InvalidBackupError`, `addLeave`, `removeLeave`, `LeaveLimitError`, `EditWindowError`, `getMeta('lastBackup')`.

Conteúdo:
- **Backup:** "Exportar backup" baixa `habitos-backup-AAAA-MM-DD.json` (Blob + link `download`; no iOS abre o menu de compartilhar). "Importar" abre `<input type="file" accept="application/json">`, confirma ("Isso substitui todos os dados atuais") e mostra erro amigável em `InvalidBackupError`.
- **Licença:** escolher data, marcar/desmarcar, saldo "N de 20 dias usados em AAAA"; mostrar a mensagem de `LeaveLimitError`/`EditWindowError`.
- **Aviso de backup:** em `App`, faixa âmbar no topo se `lastBackup` não existir ou tiver mais de 7 dias, com atalho para Ajustes.
- **PWA:** manifest `name: 'Special Forces Habits'`, `short_name: 'SF Habits'`, `display: 'standalone'`, `background_color`/`theme_color: '#0A0B0D'`, ícones gerados de `public/icon.svg` com `@vite-pwa/assets-generator` (inclui `apple-touch-icon` 180px). `index.html` com `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, `viewport-fit=cover`. Service worker faz precache de tudo (offline).
- **`main.tsx`:** `navigator.storage?.persist?.()` na abertura.
- **README:** rodar localmente; testar no iPhone na mesma rede (`npm run dev -- --host`); publicar o `dist/` no Cloudflare Pages ou Netlify (build `npm run build`, pasta `dist`); instalar via Safari → Compartilhar → Adicionar à Tela de Início; rotina de backup.

- [ ] **Step 1: Teste que falha**

```tsx
test('importar arquivo inválido mostra erro e mantém dados', async () => {
  render(<SettingsScreen />)
  const file = new File(['{"x":1}'], 'b.json', { type: 'application/json' })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  await userEvent.upload(screen.getByLabelText('Importar backup'), file)
  expect(await screen.findByText('Arquivo de backup inválido. Nada foi alterado.')).toBeInTheDocument()
})
test('licença acima do limite mostra mensagem', async () => {
  // 20 licenças já gravadas no ano → marcar outra exibe "Limite de 20 dias de licença por ano atingido."
})
```

(Escrever o segundo teste por completo seguindo o primeiro, com a mensagem exata acima.)

- [ ] **Step 2:** Rodar → FAIL.
- [ ] **Step 3:** Implementar tela, manifest, ícones, metas do iOS e README.
- [ ] **Step 4:** `npm test` → tudo PASS; `npm run build && npx vite preview` → no DevTools, Application mostra manifest válido e service worker ativo; recarregar offline continua funcionando.
- [ ] **Step 5:** Commit `feat: ajustes, backup, licença e PWA instalável`.

---

## Depois do plano (com o usuário)

- Publicar o `dist/` (ação do usuário ou com aprovação explícita, porque é publicação externa).
- Instalar no iPhone e usar por 1–2 semanas; calibrar pontos e limites com base no uso real.
- Conferir os nomes dos níveis 37–42 contra o jogo e ajustar `ranks.ts` se necessário.
