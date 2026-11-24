import { BarChart3, CalendarCheck, ListChecks, LogOut, Target, Trophy } from 'lucide-react'
import clsx from 'clsx'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../lib/authContext'
import { Logo } from './ui'

const NAV = [
  { to: '/', label: 'Hoje', icon: CalendarCheck, end: true },
  { to: '/habitos', label: 'Hábitos', icon: ListChecks },
  { to: '/metas', label: 'Metas', icon: Target },
  { to: '/estatisticas', label: 'Estatísticas', icon: BarChart3 },
  { to: '/conquistas', label: 'Conquistas', icon: Trophy },
]

export function Layout() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/60 p-5 backdrop-blur md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <Logo />
          <div>
            <div className="text-lg leading-none font-bold tracking-tight">Hermes</div>
            <div className="mt-1 text-xs text-muted">hábitos e metas</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Principal">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive ? 'bg-brand-500/10 text-brand-300 ring-1 ring-brand-500/25' : 'text-muted hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              <Icon className="size-[18px]" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-surface-2/60 p-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-brand-500/15 text-sm font-bold text-brand-300">
            {user?.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{user?.name}</div>
            <div className="truncate text-xs text-muted">{user?.email}</div>
          </div>
          <button className="btn-icon" onClick={logout} aria-label="Sair" title="Sair">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <Logo size={30} />
          <span className="font-bold">Hermes</span>
        </div>
        <button className="btn-icon" onClick={logout} aria-label="Sair">
          <LogOut className="size-4" />
        </button>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-12">
        <Outlet />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Navegação inferior"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-brand-400' : 'text-faint')
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
