import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useConversationSocket } from './useConversationSocket'

type Handler = (payload?: unknown) => void

const mocks = vi.hoisted(() => ({
  io: vi.fn(),
  getAccessToken: vi.fn(),
  handlers: new Map<string, Array<(payload?: unknown) => void>>(),
}))

vi.mock('socket.io-client', () => ({ io: mocks.io }))
vi.mock('../../lib/api/client', () => ({ API_BASE_URL: '' }))
vi.mock('../session/token-store', () => ({ getAccessToken: mocks.getAccessToken }))

describe('useConversationSocket', () => {
  const socket = {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.handlers.clear()
    mocks.getAccessToken.mockReturnValue('access-token')
    socket.on.mockImplementation((event: string, handler: Handler) => {
      const list = mocks.handlers.get(event) ?? []
      list.push(handler)
      mocks.handlers.set(event, list)
      return socket
    })
    mocks.io.mockReturnValue(socket)
  })

  it('rejoint le namespace conversations et reçoit message.created', async () => {
    const onMessage = vi.fn()
    const { unmount } = renderHook(() =>
      useConversationSocket({ conversationId: 'conv-1', onMessage }),
    )

    expect(mocks.io).toHaveBeenCalledWith(
      '/conversations',
      expect.objectContaining({ auth: { token: 'access-token' } }),
    )

    await act(async () => {
      for (const handler of mocks.handlers.get('connect') ?? []) handler()
    })
    expect(socket.emit).toHaveBeenCalledWith('conversation:join', {
      conversationId: 'conv-1',
    })

    const message = {
      id: 'message-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      body: 'Bonjour',
      createdAt: '2026-11-29T10:00:00.000Z',
    }

    await act(async () => {
      for (const handler of mocks.handlers.get('message.created') ?? []) handler(message)
    })
    expect(onMessage).toHaveBeenCalledWith(message)

    unmount()
    expect(socket.disconnect).toHaveBeenCalled()
  })
})
