import { useMemo, useState } from 'react'
import { Award, Crosshair, Flame, ListChecks, Settings, Shield } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAppData } from './db/useAppData'
import { computeCareer } from './domain/career'
import { todayISO } from './domain/dates'
import { PromotionOverlay } from './ui/PromotionOverlay'
import { BadgesScreen } from './ui/screens/BadgesScreen'
import { BarracksScreen } from './ui/screens/BarracksScreen'
import { CareerScreen } from './ui/screens/CareerScreen'
import { HabitsScreen } from './ui/screens/HabitsScreen'
import { SettingsScreen } from './ui/screens/SettingsScreen'
import { StatsScreen } from './ui/screens/StatsScreen'
import { TodayScreen } from './ui/screens/TodayScreen'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/db'

export type Tab = 'today' | 'barracks' | 'stats' | 'career' | 'badges' | 'habits' | 'settings'

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Hoje', icon: Crosshair },
  { id: 'stats', label: 'Evolução', icon: Flame },
  { id: 'career', label: 'Carreira', icon: Shield },
  { id: 'badges', label: 'Brevês', icon: Award },
  { id: 'habits', label: 'Hábitos', icon: ListChecks },
  { id: 'settings', label: 'Ajustes', icon: Settings },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('today')
  const data = useAppData()
  const today = todayISO()
  const lastBackup = useLiveQuery(async () => ((await db.meta.get('lastBackup'))?.value as string | undefined) ?? null, [])
  const backupStale =
    lastBackup !== undefined && (data?.habits.length ?? 0) > 0 &&
    (lastBackup === null || Date.now() - new Date(lastBackup).getTime() > 7 * 24 * 3600 * 1000)
  const navTab: Tab = tab === 'barracks' ? 'today' : tab
  const level = useMemo(() => (data ? computeCareer(data, today).level : null), [data, today])

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      {backupStale && tab !== 'settings' && (
        <button
          type="button"
          onClick={() => setTab('settings')}
          className="mx-4 mt-3 border border-gain/60 bg-gain/10 px-3 py-2 text-left text-sm text-gain"
        >
          Nenhum backup nos últimos 7 dias. Toque para exportar.
        </button>
      )}
      <main className="flex-1 px-4 pt-4 pb-28">
        {tab === 'today' && <TodayScreen
            onGoHabits={() => setTab('habits')}
            onGoCareer={() => setTab('career')}
            onGoBarracks={() => setTab('barracks')}
          />}
        {tab === 'barracks' && <BarracksScreen onBack={() => setTab('today')} />}
        {tab === 'stats' && <StatsScreen />}
        {tab === 'career' && <CareerScreen />}
        {tab === 'badges' && <BadgesScreen />}
        {tab === 'habits' && <HabitsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>

      {level !== null && <PromotionOverlay level={level} />}

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-night/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto flex max-w-md">
          {TABS.map(({ id, label, icon: Icon }) => (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => setTab(id)}
                aria-current={navTab === id ? 'page' : undefined}
                className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 font-hud text-[11px] font-semibold tracking-wide uppercase transition-colors ${
                  navTab === id ? 'text-accent' : 'text-muted'
                }`}
              >
                <Icon size={20} strokeWidth={navTab === id ? 2.4 : 1.8} aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
