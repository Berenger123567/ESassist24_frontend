import { beforeEach, describe, expect, it, vi } from 'vitest'
import { acceptLegalConsents, getLatestLegalDocument, listMyLegalConsents } from './session-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({
  api: apiMock,
  API_BASE_URL: '',
  ApiError: class ApiError extends Error {
    readonly code: string
    readonly status: number
    readonly details?: Record<string, unknown>

    constructor(
      message: string,
      code: string,
      status: number,
      details?: Record<string, unknown>,
    ) {
      super(message)
      this.name = 'ApiError'
      this.code = code
      this.status = status
      this.details = details
    }
  },
  createIdempotencyKey: () => 'test-key',
  idempotencyHeaders: () => ({ 'idempotency-key': 'test-key' }),
}))

vi.mock('./token-store', () => ({
  getCsrfToken: () => null,
  getDeviceId: () => 'device-1',
  setAccessToken: vi.fn(),
  setCsrfToken: vi.fn(),
  clearStoredAuth: vi.fn(),
}))

describe('wrappers légaux web', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lit la dernière version d’un document', async () => {
    const document = {
      id: 'doc-1',
      type: 'TERMS',
      version: '1.0.0',
      title: 'Conditions générales',
      content: 'Texte',
      publishedAt: '2026-11-28T00:00:00.000Z',
    }
    apiMock.GET.mockResolvedValue({ data: document })

    await expect(getLatestLegalDocument('TERMS')).resolves.toEqual(document)
    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/legal/documents/{type}/latest', {
      params: { path: { type: 'TERMS' } },
    })
  })

  it('enregistre les trois consentements avec leur version', async () => {
    apiMock.POST.mockResolvedValue({ data: [] })
    const documents = [
      { type: 'TERMS', version: '1.0.0' },
      { type: 'PRIVACY', version: '1.0.0' },
      { type: 'GEO_CONSENT', version: '1.0.0' },
    ] as const

    await acceptLegalConsents([...documents])

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/legal/consents', {
      body: { documents: [...documents] },
    })
  })

  it('liste les consentements déjà acceptés', async () => {
    apiMock.GET.mockResolvedValue({ data: [] })
    await listMyLegalConsents()
    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/legal/consents/mine', {})
  })
})
