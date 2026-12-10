import { ApiError, api, idempotencyHeaders } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type Mission = components['schemas']['MissionResponseDto']
export type MissionStatus = Mission['status']
export type ArrivalCode = components['schemas']['ArrivalCodeResponseDto']
export type Conversation = components['schemas']['ConversationResponseDto']
export type Message = components['schemas']['MessageResponseDto']
export type Quote = components['schemas']['QuoteResponseDto']
export type QuoteStatus = Quote['status']
export type ServiceReport = components['schemas']['ServiceReportResponseDto']
export type ChecklistItem = components['schemas']['ChecklistItemDto']
export type MissionStatusUpdate = components['schemas']['MissionStatusUpdateDto']
export type MissionEvent = components['schemas']['MissionEventResponseDto']
export type MissionTracking = components['schemas']['MissionTrackingDto']
export type PositionAck = components['schemas']['PositionAckDto']
export type ChecklistResponse = components['schemas']['ChecklistResponseDto']

function emptyResponse(): never {
  throw new ApiError('Réponse vide du serveur.', 'EMPTY_RESPONSE', 0)
}

export async function listMissions(): Promise<Mission[]> {
  const { data } = await api.GET('/api/v1/missions', {})
  return data?.data ?? []
}

export async function getMission(id: string): Promise<Mission> {
  const { data } = await api.GET('/api/v1/missions/{id}', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function generateArrivalCode(missionId: string): Promise<ArrivalCode> {
  const { data } = await api.POST('/api/v1/missions/{id}/arrival-code', {
    params: { path: { id: missionId } },
  })
  return data ?? emptyResponse()
}

export async function verifyArrivalCode(missionId: string, code: string): Promise<Mission> {
  const { data } = await api.POST('/api/v1/missions/{id}/arrival-code/verify', {
    params: { path: { id: missionId } },
    body: { code },
  })
  return data ?? emptyResponse()
}

export async function createMissionEvent(
  missionId: string,
  type: 'DEPARTED' | 'ARRIVED',
): Promise<MissionEvent> {
  const { data } = await api.POST('/api/v1/missions/{id}/events', {
    params: { path: { id: missionId } },
    body: { type },
  })
  return data ?? emptyResponse()
}

export async function getMissionTracking(missionId: string): Promise<MissionTracking> {
  const { data } = await api.GET('/api/v1/missions/{id}/tracking', {
    params: { path: { id: missionId } },
  })
  return data ?? emptyResponse()
}

export async function startMission(
  missionId: string,
  reason?: string,
): Promise<MissionStatusUpdate> {
  const { data } = await api.POST('/api/v1/missions/{id}/start', {
    params: { path: { id: missionId } },
    body: { reason },
  })
  return data ?? emptyResponse()
}

export async function shareMissionPosition(
  missionId: string,
  position: { lat: number; lng: number; accuracyMeters?: number },
): Promise<PositionAck> {
  const { data } = await api.POST('/api/v1/missions/{id}/positions', {
    params: { path: { id: missionId } },
    body: position,
  })
  return data ?? emptyResponse()
}

export async function listConversations(): Promise<Conversation[]> {
  const { data } = await api.GET('/api/v1/conversations', {})
  return data?.data ?? []
}

export async function findConversationForMission(
  missionId: string,
): Promise<Conversation | null> {
  const conversations = await listConversations()
  return conversations.find((c) => c.missionId === missionId) ?? null
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  const { data } = await api.GET('/api/v1/conversations/{id}/messages', {
    params: { path: { id: conversationId }, query: { after: '', limit: '100' } },
  })
  return data?.data ?? []
}

export async function sendMessage(conversationId: string, body: string): Promise<Message> {
  const { data } = await api.POST('/api/v1/conversations/{id}/messages', {
    params: { path: { id: conversationId } },
    body: { body },
  })
  return data ?? emptyResponse()
}

export async function listQuotes(missionId: string): Promise<Quote[]> {
  const { data } = await api.GET('/api/v1/missions/{id}/quotes', {
    params: { path: { id: missionId } },
  })
  return data?.data ?? []
}

export async function createQuote(
  missionId: string,
  input: {
    lines: { label: string; quantity: number; unitPriceCents: number }[]
    validUntil: string
    notes?: string
  },
): Promise<Quote> {
  const { data } = await api.POST('/api/v1/missions/{id}/quotes', {
    params: { path: { id: missionId } },
    body: input,
  })
  return data ?? emptyResponse()
}

export async function acceptQuote(quoteId: string): Promise<MissionStatusUpdate> {
  const { data } = await api.POST('/api/v1/quotes/{id}/accept', {
    params: { path: { id: quoteId }, header: idempotencyHeaders() },
  })
  return data ?? emptyResponse()
}

export async function rejectQuote(quoteId: string): Promise<MissionStatusUpdate> {
  const { data } = await api.POST('/api/v1/quotes/{id}/reject', {
    params: { path: { id: quoteId } },
  })
  return data ?? emptyResponse()
}

export async function createServiceReport(
  missionId: string,
  input: { summary: string; checklist: ChecklistItem[] },
): Promise<ServiceReport> {
  const { data } = await api.POST('/api/v1/missions/{id}/report', {
    params: { path: { id: missionId } },
    body: input,
  })
  return data ?? emptyResponse()
}

export async function getServiceReport(missionId: string): Promise<ServiceReport> {
  const { data } = await api.GET('/api/v1/missions/{id}/report', {
    params: { path: { id: missionId } },
  })
  return data ?? emptyResponse()
}

export async function updateMissionChecklist(
  missionId: string,
  checklist: ChecklistItem[],
): Promise<ChecklistResponse> {
  const { data } = await api.PUT('/api/v1/missions/{id}/checklist', {
    params: { path: { id: missionId } },
    body: { checklist },
  })
  return data ?? emptyResponse()
}

export async function closeMission(missionId: string): Promise<MissionStatusUpdate> {
  const { data } = await api.POST('/api/v1/missions/{id}/close', {
    params: { path: { id: missionId } },
  })
  return data ?? emptyResponse()
}
