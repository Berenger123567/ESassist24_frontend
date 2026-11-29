import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelSubscription,
  confirmPayment,
  createMissionPaymentIntent,
  createPayment,
  getMyLedgerEntries,
  listMySubscriptions,
  subscribe,
} from './payments-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({ api: apiMock }))

describe('payments-api', () => {
  beforeEach(() => {
    apiMock.GET.mockReset()
    apiMock.POST.mockReset()
  })

  it('envoie une clé d’idempotence pour une intention de mission', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'intent-1' } })

    await createMissionPaymentIntent('mission-1')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/payments/missions/{id}/intent', {
      params: {
        path: { id: 'mission-1' },
        header: { 'idempotency-key': expect.any(String) },
      },
    })
  })

  it('envoie une clé d’idempotence lors de la création d’un paiement', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'payment-1' } })

    await createPayment({ missionId: 'mission-1' })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/payments', {
      params: { header: { 'idempotency-key': expect.any(String) } },
      body: { missionId: 'mission-1' },
    })
  })

  it('envoie une clé d’idempotence lors de la confirmation', async () => {
    apiMock.POST.mockResolvedValue({ data: { intentId: 'payment-1' } })

    await confirmPayment('payment-1')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/payments/{id}/confirm', {
      params: {
        path: { id: 'payment-1' },
        header: { 'idempotency-key': expect.any(String) },
      },
    })
  })

  it('transmet le curseur et la limite des écritures du grand livre', async () => {
    apiMock.GET.mockResolvedValue({ data: { data: [], nextCursor: null } })

    await getMyLedgerEntries({ cursor: 'curseur-1', limit: 10 })

    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/ledger/me/entries', {
      params: { query: { cursor: 'curseur-1', limit: 10 } },
    })
  })

  it('transmet le curseur et la limite des abonnements', async () => {
    apiMock.GET.mockResolvedValue({ data: { data: [], nextCursor: null } })

    await listMySubscriptions({ cursor: 'curseur-2', limit: 20 })

    expect(apiMock.GET).toHaveBeenCalledWith('/api/v1/subscriptions/mine', {
      params: { query: { cursor: 'curseur-2', limit: 20 } },
    })
  })

  it('envoie le corps attendu lors d’une souscription', async () => {
    apiMock.POST.mockResolvedValue({ data: { subscriptionId: 'sub-1' } })

    await subscribe({ plan: 'PRO', autoRenew: true })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/subscriptions', {
      body: { plan: 'PRO', autoRenew: true },
    })
  })

  it('utilise le chemin d’annulation d’abonnement', async () => {
    apiMock.POST.mockResolvedValue({ data: { id: 'sub-1', status: 'CANCELLED' } })

    await cancelSubscription('sub-1', { reason: 'Changement de formule' })

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/subscriptions/{id}/cancel', {
      params: { path: { id: 'sub-1' } },
      body: { reason: 'Changement de formule' },
    })
  })
})
