import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { hasAnyRole, useSession } from './session-context'
import type { RoleCode } from './session-context'

interface RequireRolesProps {
  roles: RoleCode[]
  children: ReactNode
  redirectTo?: string
}

export function RequireRoles({ roles, children, redirectTo = '/app' }: RequireRolesProps) {
  const { status, session } = useSession()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <span>Vérification de la session…</span>
      </div>
    )
  }

  if (status === 'anonymous' || !session) {
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  }

  if (!hasAnyRole(session.user.roles, roles)) {
    return <Navigate to={redirectTo} replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
