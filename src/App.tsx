import { useState } from 'react'
import { Award, Crosshair, ListChecks, Settings, Shield } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { TodayScreen } from './ui/screens/TodayScreen'
import { HabitsScreen } from './ui/screens/HabitsScreen'

export type Tab = 'today' | 'career' | 'badges' | 'habits' | 'settings'

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Hoje', icon: Crosshair },
  { id: 'career', label: 'Carreira', icon: Shield },
  { id: 'badges', label: 'Brevês', icon: Award },
  { id: 'habits', label: 'Hábitos', icon: ListChecks },
  { id: 'settings', label: 'Ajustes', icon: Settings },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('today')
  const current = TABS.find((t) => t.id === tab)!

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <main className="flex-1 px-4 pt-4 pb-28">
        {tab === 'today' ? (
          <TodayScreen onGoHabits={() => setTab('habits')} />
        ) : tab === 'habits' ? (
          <HabitsScreen />
        ) : (
          <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">{current.label}</h1>
        )}
      </main>
      <nav
        className="fixed inset-x-0 bottom-0 border-t border-line bg-night/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="mx-auto flex max-w-md">
          {TABS.map(({ id, label, icon: Icon }) => (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 font-hud text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                  tab === id ? 'text-accent' : 'text-muted'
                }`}
              >
                <Icon size={20} strokeWidth={tab === id ? 2.4 : 1.8} aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
