import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decideAdminVerification } from './admin-api'
import type { VerificationDecision } from './admin-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({
  api: apiMock,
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
  createIdempotencyKey: () => 'generated-key',
  idempotencyHeaders: (key = 'generated-key') => ({ 'idempotency-key': key }),
}))

describe('admin-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('envoie une décision de vérification avec la clé d’idempotence', async () => {
    const decision = {
      decision: 'VERIFIED',
      reasonCode: 'VERIFIED_OK',
      reasonText: 'Dossier complet',
    } as VerificationDecision
    apiMock.POST.mockResolvedValue({ data: { status: 'VERIFIED' } })

    await decideAdminVerification('verification-1', decision, 'key-123')

    expect(apiMock.POST).toHaveBeenCalledWith(
      '/api/v1/admin/verifications/{id}/decision',
      {
        params: {
          path: { id: 'verification-1' },
          header: { 'idempotency-key': 'key-123' },
        },
        body: decision,
      },
    )
  })
})
