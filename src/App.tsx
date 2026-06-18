import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { isSupabaseConfigured } from '@/lib/supabase'
import { SetupNotice } from '@/app/SetupNotice'
import { RequireAuth } from '@/app/RequireAuth'
import { Layout } from '@/app/Layout'
import { AuthPage } from '@/features/auth/AuthPage'
import { CenterSpinner } from '@/components/ui'

// Feature pages are code-split so the initial load (auth) stays light and the
// chart library only loads when a stats/dashboard view is first opened.
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
)
const ExercisesPage = lazy(() =>
  import('@/features/exercises/ExercisesPage').then((m) => ({
    default: m.ExercisesPage,
  })),
)
const WorkoutsPage = lazy(() =>
  import('@/features/workouts/WorkoutsPage').then((m) => ({
    default: m.WorkoutsPage,
  })),
)
const WorkoutEditorPage = lazy(() =>
  import('@/features/workouts/WorkoutEditorPage').then((m) => ({
    default: m.WorkoutEditorPage,
  })),
)
const RunPickerPage = lazy(() =>
  import('@/features/sessions/RunPickerPage').then((m) => ({
    default: m.RunPickerPage,
  })),
)
const RunPage = lazy(() =>
  import('@/features/sessions/RunPage').then((m) => ({ default: m.RunPage })),
)
const StatsPage = lazy(() =>
  import('@/features/stats/StatsPage').then((m) => ({ default: m.StatsPage })),
)
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
)

// Matches Vite's `base` (e.g. "/gym/" on GitHub Pages, "/" elsewhere) so routes
// resolve correctly under a subpath.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined

export default function App() {
  if (!isSupabaseConfigured) return <SetupNotice />

  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<CenterSpinner />}>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/exercises" element={<ExercisesPage />} />
              <Route path="/workouts" element={<WorkoutsPage />} />
              <Route path="/workouts/:id" element={<WorkoutEditorPage />} />
              <Route path="/run" element={<RunPickerPage />} />
              <Route path="/run/:workoutId" element={<RunPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
