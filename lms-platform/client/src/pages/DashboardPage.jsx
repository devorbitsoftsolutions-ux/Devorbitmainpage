import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * DashboardPage - role-based redirect.
 * This component acts as a central dashboard entry point and redirects
 * users to their role-specific dashboard.
 */
export default function DashboardPage() {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" />

  switch (user.role) {
    case 'mentor':
      return <Navigate to="/mentor" />
    case 'admin':
      return <Navigate to="/admin" />
    case 'intern':
    default:
      return <Navigate to="/" />
  }
}
