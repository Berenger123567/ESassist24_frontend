import { ApiError, api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type Notification = components['schemas']['NotificationResponseDto']
export type NotificationPage = components['schemas']['NotificationPageDto']
export type LegalDocument = components['schemas']['LegalDocumentResponseDto']
export type LegalDocumentType = LegalDocument['type']
export type DataRequest = components['schemas']['DataRequestResponseDto']

function requiredData<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
  }
  return value
}

export async function listNotifications(unreadOnly = false): Promise<NotificationPage> {
  const { data } = await api.GET('/api/v1/notifications', {
    params: { query: { unreadOnly, limit: 30 } },
  })
  const page = requiredData(data)
  return { data: page.data ?? [], nextCursor: page.nextCursor ?? null }
}

export async function markNotificationRead(id: string): Promise<Notification> {
  const { data } = await api.PATCH('/api/v1/notifications/{id}/read', {
    params: { path: { id } },
  })
  return requiredData(data)
}

export async function getLatestLegalDocument(type: LegalDocumentType): Promise<LegalDocument> {
  const { data } = await api.GET('/api/v1/legal/documents/{type}/latest', {
    params: { path: { type } },
  })
  return requiredData(data)
}

export async function listMyDataRequests(): Promise<DataRequest[]> {
  const { data } = await api.GET('/api/v1/me/data-requests', {})
  return data ?? []
}

export async function createDataRequest(input: {
  type: DataRequest['type']
  details?: string
}): Promise<DataRequest> {
  const { data } = await api.POST('/api/v1/me/data-requests', { body: input })
  return requiredData(data)
}
