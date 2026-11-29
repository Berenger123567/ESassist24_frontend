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
          user: { id: 'user-1', roles },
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
    <MemoryRouter initialEntries={['/app/pro/demandes']}>
      <Routes>
        <Route
          path="/app/pro/demandes"
          element={
            <RequireRoles roles={['PROFESSIONAL']}>
              <div>Espace pro</div>
            </RequireRoles>
          }
        />
        <Route path="/app" element={<div>Tableau de bord</div>} />
        <Route path="/connexion" element={<div>Connexion</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireRoles web', () => {
  beforeEach(() => {
    vi.mocked(useSession).mockReset()
  })

  it('affiche les enfants lorsque le rôle est autorisé', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(['PROFESSIONAL']))
    renderGuard()
    expect(await screen.findByText('Espace pro')).toBeInTheDocument()
  })

  it('redirige un rôle non autorisé', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(['CLIENT']))
    renderGuard()
    expect(await screen.findByText('Tableau de bord')).toBeInTheDocument()
  })

  it('redirige un visiteur anonyme vers la connexion', async () => {
    vi.mocked(useSession).mockReturnValue(sessionValue(null, 'anonymous'))
    renderGuard()
    expect(await screen.findByText('Connexion')).toBeInTheDocument()
  })
})
