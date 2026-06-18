import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/app/auth'
import { Spinner } from '@/components/ui'

export function RequireAuth() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (!user) return <Navigate to="/auth" replace />

  return <Outlet />
}
