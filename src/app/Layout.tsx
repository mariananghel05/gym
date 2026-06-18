import { NavLink, Outlet } from 'react-router-dom'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import {
  HomeIcon,
  DumbbellIcon,
  ListIcon,
  PlayIcon,
  ChartIcon,
} from '@/components/Icon'

const tabs = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/exercises', label: 'Exercises', icon: DumbbellIcon, end: false },
  { to: '/run', label: 'Run', icon: PlayIcon, end: false, center: true },
  { to: '/workouts', label: 'Workouts', icon: ListIcon, end: false },
  { to: '/stats', label: 'Stats', icon: ChartIcon, end: false },
]

export function Layout() {
  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-col">
      <main className="flex-1 px-4 pt-6 pb-28">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-800 bg-slate-900/95 backdrop-blur pb-safe">
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-1 py-2 text-[0.7rem] font-medium',
                  isActive ? 'text-indigo-400' : 'text-slate-500',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex items-center justify-center rounded-xl transition-colors',
                      tab.center
                        ? 'h-11 w-11 -mt-3 text-white shadow-lg ' +
                            (isActive ? 'bg-indigo-500' : 'bg-indigo-600/90')
                        : 'h-7 w-7',
                    )}
                  >
                    <tab.icon size={tab.center ? 24 : 22} />
                  </span>
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

/** Shared page header with a title and optional trailing action. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-50">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}
