import { ApiError, api } from '../../lib/api/client'
import type { components, operations } from '../../lib/api/schema'

type NotificationPage = components['schemas']['NotificationPageDto']
type Notification = components['schemas']['NotificationResponseDto']
type Device = components['schemas']['DeviceResponseDto']
type RegisterDeviceInput = components['schemas']['RegisterDeviceDto']
type ListNotificationsParams = NonNullable<
  operations['NotificationsController_list']['parameters']['query']
>

function requiredData<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
  }
  return value
}

export async function listNotifications(
  params: ListNotificationsParams = {},
): Promise<NotificationPage> {
  const { data } = await api.GET('/api/v1/notifications', { params: { query: params } })
  const page = requiredData(data)
  return { data: page.data ?? [], nextCursor: page.nextCursor ?? null }
}

export async function registerDevice(input: RegisterDeviceInput): Promise<Device> {
  const { data } = await api.POST('/api/v1/devices', { body: input })
  return requiredData(data)
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const { data } = await api.PATCH('/api/v1/notifications/{id}/read', {
    params: { path: { id } },
  })
  return requiredData(data)
}

export async function unregisterDevice(id: string): Promise<void> {
  await api.DELETE('/api/v1/devices/{id}', { params: { path: { id } } })
}
