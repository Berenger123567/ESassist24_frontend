import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ProfileSetupPage } from './ProfileSetupPage'

const api = vi.hoisted(() => ({
  listZones: vi.fn(),
  getLatestLegalDocument: vi.fn(),
  listMyLegalConsents: vi.fn(),
  acceptLegalConsents: vi.fn(),
  updateProfile: vi.fn(),
}))

vi.mock('../lib/api/client', () => ({
  ApiError: class ApiError extends Error {
    readonly code = 'UNKNOWN'
    readonly status = 0
  },
}))

vi.mock('../features/session/session-context', () => ({
  useSession: () => ({
    status: 'authenticated',
    session: {
      user: { id: 'user-1', roles: ['CLIENT'] },
      accessToken: 'token',
      expiresAt: Date.now() + 60_000,
      phone: '+22997000000',
    },
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}))

vi.mock('../features/session/session-api', () => ({
  LEGAL_DOCUMENT_TYPES: ['TERMS', 'PRIVACY', 'GEO_CONSENT'],
  listZones: api.listZones,
  getLatestLegalDocument: api.getLatestLegalDocument,
  listMyLegalConsents: api.listMyLegalConsents,
  acceptLegalConsents: api.acceptLegalConsents,
  updateProfile: api.updateProfile,
}))

describe('ProfileSetupPage', () => {
  it('exige les trois consentements avant d’enregistrer le profil', async () => {
    api.listZones.mockResolvedValue([
      { id: 'zone-1', name: 'Cotonou', department: 'Littoral', code: 'COTONOU' },
    ])
    api.getLatestLegalDocument.mockImplementation(async (type: string) => ({
      id: `doc-${type}`,
      type,
      version: '1.0.0',
      title:
        type === 'TERMS'
          ? 'Conditions générales'
          : type === 'PRIVACY'
            ? 'Politique de confidentialité'
            : 'Consentement géolocalisation',
      content: 'Texte du document',
      publishedAt: '2026-11-28T00:00:00.000Z',
    }))
    api.listMyLegalConsents.mockResolvedValue([])
    api.acceptLegalConsents.mockResolvedValue([])
    api.updateProfile.mockResolvedValue({})

    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/connexion/profil']}>
        <Routes>
          <Route path="/connexion/profil" element={<ProfileSetupPage />} />
          <Route path="/app" element={<div>Espace personnel</div>} />
        </Routes>
      </MemoryRouter>,
    )

    const submit = await screen.findByRole('button', { name: /Accepter et ouvrir mon espace/ })
    expect(submit).toBeDisabled()

    await user.type(screen.getByLabelText('Prénom'), 'Awa')
    await user.type(screen.getByLabelText('Nom'), 'Dossou')

    const zoneSelect = screen.getByLabelText('Commune de résidence')
    const option = await within(zoneSelect).findByRole('option', { name: /Cotonou/ })
    await user.selectOptions(zoneSelect, option)

    await user.click(await screen.findByLabelText(/Conditions générales/))
    await user.click(await screen.findByLabelText(/Politique de confidentialité/))
    await user.click(await screen.findByLabelText(/Consentement géolocalisation/))

    await waitFor(() => expect(submit).toBeEnabled())
    await user.click(submit)

    await waitFor(() => expect(api.acceptLegalConsents).toHaveBeenCalledTimes(1))
    expect(api.acceptLegalConsents).toHaveBeenCalledWith([
      { type: 'TERMS', version: '1.0.0' },
      { type: 'PRIVACY', version: '1.0.0' },
      { type: 'GEO_CONSENT', version: '1.0.0' },
    ])
    expect(api.updateProfile).toHaveBeenCalledWith({
      firstName: 'Awa',
      lastName: 'Dossou',
      zoneId: 'zone-1',
    })
    expect(await screen.findByText('Espace personnel')).toBeInTheDocument()
  })
})
