import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireRoles } from './RequireRoles'
import { useSession } from './session-context'
import type { RoleCode, SessionStatus } from './session-context'

vi.mock('./session-context', () => ({
  hasAnyRole: (userRoles: readonly string[], allowedRoles: readonly string[]) =>
    allowedRoles.some((role) => userRoles.includes(role)),
  useSession: vi.fn(),
}))

function sessionValue(
  roles: RoleCode[] | null,
  status: SessionStatus = 'authenticated',
): ReturnType<typeof useSession> {
  return {
    status,
    session: roles
      ? {
          user: { id: 'admin-1', roles },
          accessToken: 'token',
          expiresAt: Date.now() + 60_000,
        }
      : null,
    signIn: vi.fn(),
    signOut: vi.fn(async () => {}),
  }
}

function renderGuard() {
  render(
    <MemoryRouter initialEntries={['/app/evaluations/assignations']}>
      <Routes>
        <Route
          path="/app/evaluations/assignations"
          element={
            <RequireRoles roles={['ADMIN']}>
              <div>Assignations</div>
            </RequireRoles>
          }
        />
        <Route path="/app" element={<div>Console</div>} />
        <Route path="/connexion" element={<div>Connexion admin</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireRoles admin', () => {
  beforeEach(() => {
    vi.mocked(useSession).mockReset()
  })

  it('autorise un administrateur', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(['ADMIN']))
    renderGuard()
    expect(await screen.findByText('Assignations')).toBeInTheDocument()
  })

  it('refuse un évaluateur sur une page admin', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(['EVALUATOR']))
    renderGuard()
    expect(await screen.findByText('Console')).toBeInTheDocument()
  })

  it('refuse un visiteur anonyme', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(null, 'anonymous'))
    renderGuard()
    expect(await screen.findByText('Connexion admin')).toBeInTheDocument()
  })
})
