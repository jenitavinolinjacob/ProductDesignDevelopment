import { Navigate, Outlet } from 'react-router-dom'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSpinner label="Checking your session…" />
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
