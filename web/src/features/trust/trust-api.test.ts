import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAppeal,
  createClaim,
  getMissionWarranty,
  listMyClaims,
  requestWarranty,
} from './trust-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
}))

const apiClientMock = vi.hoisted(() => ({
  ApiError: class extends Error {
    code: string
    status: number

    constructor(message: string, code = '', status = 500) {
      super(message)
      this.code = code
      this.status = status
    }
  },
  createIdempotencyKey: vi.fn(() => 'cle-de-test'),
  idempotencyHeaders: vi.fn((key = 'cle-de-test') => ({ 'idempotency-key': key })),
}))

vi.mock('../../lib/api/client', () => ({ api: apiMock }))
vi.mock('@ea/api-client', () => apiClientMock)

describe('trust-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('ajoute un en-tête d’idempotence à la création de réclamation', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'claim-1' } })

    await createClaim({ subject: 'Travaux non conformes', description: 'Intervention incomplète' })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/claims', {
      params: { header: { 'idempotency-key': 'cle-de-test' } },
      body: { subject: 'Travaux non conformes', description: 'Intervention incomplète' },
    })
  })

  it('utilise le chemin exact de la garantie de mission', async () => {
    apiMock.GET.mockResolvedValue({ data: { id: 'guarantee-1' } })

    await getMissionWarranty('mission-1')

    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/missions/{id}/warranty', {
      params: { path: { id: 'mission-1' } },
    })
  })

  it('transmet le corps et le chemin de la demande de garantie', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'request-1' } })

    await requestWarranty('warranty-1', {
      subject: 'Dysfonctionnement persistant',
      description: 'Le problème est toujours présent',
    })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/warranties/{id}/requests', {
      params: { path: { id: 'warranty-1' } },
      body: {
        subject: 'Dysfonctionnement persistant',
        description: 'Le problème est toujours présent',
      },
    })
  })

  it('publie l’appel sur le chemin catalogue avec son identifiant de suspension', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'appeal-1' } })

    await createAppeal({ suspensionId: 'suspension-1', body: 'Éléments nouveaux' })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/appeals', {
      params: { header: { 'idempotency-key': 'cle-de-test' } },
      body: { suspensionId: 'suspension-1', body: 'Éléments nouveaux' },
    })
  })

  it('transmet le curseur lors de la liste des réclamations', async () => {
    apiMock.GET.mockResolvedValue({ data: { data: [], nextCursor: 'curseur-suivant' } })

    const page = await listMyClaims({ cursor: 'curseur-1' })

    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/claims/mine', {
      params: {
        query: {
          limit: 20,
          cursor: 'curseur-1',
          status: undefined,
          slaBreached: undefined,
        },
      },
    })
    expect(page).toEqual({ data: [], nextCursor: 'curseur-suivant' })
  })
})
