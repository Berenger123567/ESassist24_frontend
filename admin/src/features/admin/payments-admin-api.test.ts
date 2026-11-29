import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listAdminPayments, upsertCommissionRule } from './payments-admin-api'
import type { CommissionRuleInput } from './payments-admin-api'
import { decideAppeal, resolveClaim } from './trust-admin-api'
import type { DecideAppealInput, ResolveClaimInput } from './trust-admin-api'
import { verifyBackup } from './compliance-admin-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({
  api: apiMock,
}))

vi.mock('@ea/api-client', () => ({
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

describe('admin stage 8-10 api wrappers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('transmet les filtres de liste des paiements', async () => {
    apiMock.GET.mockResolvedValue({
      data: { data: [{ id: 'payment-1' }], nextCursor: 'cursor-2' },
    })

    const result = await listAdminPayments({ cursor: 'cursor-1', limit: 20, status: 'CONFIRMED' })

    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/admin/payments', {
      params: {
        query: {
          cursor: 'cursor-1',
          limit: 20,
          status: 'CONFIRMED',
        },
      },
    })
    expect(result.nextCursor).toBe('cursor-2')
  })

  it('envoie la clé d’idempotence lors de la mise à jour d’une règle de commission', async () => {
    const input: CommissionRuleInput = {
      rateBps: 500,
      effectiveFrom: '2026-11-28T00:00:00.000Z',
    }
    apiMock.PUT.mockResolvedValue({ data: { id: 'rule-1', ...input, createdAt: input.effectiveFrom } })

    await upsertCommissionRule(input, 'key-123')

    expect(apiMock.PUT).toHaveBeenCalledWith('/api/v1/admin/commission-rules', {
      params: { header: { 'idempotency-key': 'key-123' } },
      body: input,
    })
  })

  it('envoie la clé d’idempotence lors de la résolution d’une réclamation', async () => {
    const input: ResolveClaimInput = { resolution: 'Réclamation traitée' }
    apiMock.POST.mockResolvedValue({ data: { id: 'claim-1' } })

    await resolveClaim('claim-1', input, 'key-456')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/admin/claims/{id}/resolve', {
      params: {
        path: { id: 'claim-1' },
        header: { 'idempotency-key': 'key-456' },
      },
      body: input,
    })
  })

  it('appelle la décision d’appel sur le chemin du contrat', async () => {
    const input: DecideAppealInput = { decision: 'ACCEPTED', reason: 'Pièces suffisantes' }
    apiMock.POST.mockResolvedValue({ data: { appeal: {}, suspension: {} } })

    await decideAppeal('appeal-1', input, 'key-789')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/admin/appeals/{id}/decision', {
      params: {
        path: { id: 'appeal-1' },
        header: { 'idempotency-key': 'key-789' },
      },
      body: input,
    })
  })

  it('appelle la vérification de sauvegarde sur le chemin du contrat', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'backup-1' } })

    await verifyBackup('backup-1')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/admin/backups/{id}/verify', {
      params: { path: { id: 'backup-1' } },
    })
  })
})
