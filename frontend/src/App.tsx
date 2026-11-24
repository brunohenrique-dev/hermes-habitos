import { lazy, Suspense, type ComponentType } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui'
import { useAuth } from './lib/authContext'
import { AuthPage } from './pages/AuthPage'

// Cada página vira um arquivo separado no build e só é baixada quando você entra nela.
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })))
const TodayPage = page(() => import('./pages/TodayPage'), 'TodayPage')
const HabitsPage = page(() => import('./pages/HabitsPage'), 'HabitsPage')
const HabitDetailPage = page(() => import('./pages/HabitDetailPage'), 'HabitDetailPage')
const GoalsPage = page(() => import('./pages/GoalsPage'), 'GoalsPage')
const StatsPage = page(() => import('./pages/StatsPage'), 'StatsPage')
const AchievementsPage = page(() => import('./pages/AchievementsPage'), 'AchievementsPage')
const NotFoundPage = page(() => import('./pages/NotFoundPage'), 'NotFoundPage')

function RequireAuth() {
  const { user } = useAuth()
  return user ? (
    <Suspense fallback={<Spinner />}>
      <Outlet />
    </Suspense>
  ) : (
    <Navigate to="/login" replace />
  )
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/cadastro" element={<AuthPage mode="register" />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<TodayPage />} />
          <Route path="habitos" element={<HabitsPage />} />
          <Route path="habitos/:id" element={<HabitDetailPage />} />
          <Route path="metas" element={<GoalsPage />} />
          <Route path="estatisticas" element={<StatsPage />} />
          <Route path="conquistas" element={<AchievementsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
