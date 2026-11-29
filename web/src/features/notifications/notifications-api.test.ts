import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listNotifications, markNotificationRead, registerDevice } from './notifications-api'

const API_MOCK = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
}))

vi.mock('../../lib/api/client', () => ({
  api: API_MOCK,
  ApiError: class ApiError extends Error {
    readonly code: string
    readonly status: number

    constructor(message: string, code: string, status: number) {
      super(message)
      this.name = 'ApiError'
      this.code = code
      this.status = status
    }
  },
}))

describe('wrappers notifications web', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('transmet le curseur lors de la liste des notifications', async () => {
    API_MOCK.GET.mockResolvedValue({
      data: {
        data: [
          {
            id: 'notif-1',
            type: 'MESSAGE_RECEIVED',
            title: 'Nouveau message',
            body: 'Un message est disponible.',
            status: 'SENT',
            createdAt: '2026-11-29T10:00:00.000Z',
          },
        ],
        nextCursor: 'curseur-2',
      },
    })

    const result = await listNotifications({ cursor: 'curseur-1', limit: 1, unreadOnly: true })

    expect(API_MOCK.GET).toHaveBeenCalledWith('/api/v1/notifications', {
      params: { query: { cursor: 'curseur-1', limit: 1, unreadOnly: true } },
    })
    expect(result.nextCursor).toBe('curseur-2')
    expect(result.data).toHaveLength(1)
  })

  it('marque une notification comme lue sur le chemin du contrat', async () => {
    const notification = {
      id: 'notif-1',
      type: 'MISSION_COMPLETED',
      title: 'Mission terminée',
      body: 'La mission est terminée.',
      status: 'READ',
      readAt: '2026-11-29T11:00:00.000Z',
      createdAt: '2026-11-29T10:00:00.000Z',
    }
    API_MOCK.PATCH.mockResolvedValue({ data: notification })

    await expect(markNotificationRead('notif-1')).resolves.toEqual(notification)
    expect(API_MOCK.PATCH).toHaveBeenCalledWith('/api/v1/notifications/{id}/read', {
      params: { path: { id: 'notif-1' } },
    })
  })

  it('enregistre un appareil avec le corps du contrat', async () => {
    const input = {
      deviceId: 'appareil-1',
      platform: 'WEB' as const,
      pushProvider: 'WEB_PUSH' as const,
      pushToken: 'secret-de-test',
    }
    const device = {
      id: 'device-1',
      deviceId: 'appareil-1',
      platform: 'WEB',
      pushProvider: 'WEB_PUSH',
      notificationsEnabled: true,
      lastSeenAt: '2026-11-29T10:00:00.000Z',
      createdAt: '2026-11-29T10:00:00.000Z',
    }
    API_MOCK.POST.mockResolvedValue({ data: device })

    await expect(registerDevice(input)).resolves.toEqual(device)
    expect(API_MOCK.POST).toHaveBeenCalledWith('/api/v1/devices', { body: input })
  })
})
