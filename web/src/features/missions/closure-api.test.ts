import { describe, expect, it, vi } from 'vitest'
import { acceptQuote } from './closure-api'

const apiMock = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({
  api: apiMock,
  idempotencyHeaders: (key = 'generated-key') => ({ 'idempotency-key': key }),
}))

describe('closure-api', () => {
  it('transmet une clé d’idempotence lors de l’acceptation d’un devis', async () => {
    apiMock.POST.mockResolvedValue({ data: { status: 'QUOTE_ACCEPTED' } })

    await acceptQuote('quote-1')

    expect(apiMock.POST).toHaveBeenCalledWith('/api/v1/quotes/{id}/accept', {
      params: {
        path: { id: 'quote-1' },
        header: { 'idempotency-key': 'generated-key' },
      },
    })
  })
})
