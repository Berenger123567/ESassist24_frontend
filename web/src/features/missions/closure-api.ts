/**
 * Étape 7 — devis, suivi et compte rendu.
 *
 * Les transitions restent entièrement côté serveur : l'interface n'affiche que
 * les actions autorisées par le statut courant et affiche la réponse du contrat.
 */

import { api, idempotencyHeaders } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type Quote = components['schemas']['QuoteResponseDto']
export type QuoteStatus = Quote['status']
export type QuoteLine = components['schemas']['QuoteLineResponseDto']
export type ServiceReport = components['schemas']['ServiceReportResponseDto']
export type ChecklistItem = components['schemas']['ChecklistItemDto']
export type MissionStatusUpdate = components['schemas']['MissionStatusUpdateDto']
export type MissionEvent = components['schemas']['MissionEventResponseDto']
export type MissionTracking = components['schemas']['MissionTrackingDto']
export type TrackedPosition = components['schemas']['TrackedPositionDto']
export type PositionAck = components['schemas']['PositionAckDto']
export type ChecklistResponse = components['schemas']['ChecklistResponseDto']

function emptyResponse(): never {
  throw new Error('EMPTY_RESPONSE')
}

// ─── Devis ─────────────────────────────────────────────────────────────────

export async function listQuotes(missionId: string): Promise<Quote[]> {
  const { data } = await api.GET('/api/v1/missions/{id}/quotes', {
    params: { path: { id: missionId } },
  })
  return data?.data ?? []
}

export interface CreateQuoteInput {
  lines: { label: string; quantity: number; unitPriceCents: number }[]
  validUntil: string
  notes?: string
}

export async function createQuote(
  missionId: string,
  input: CreateQuoteInput,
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

/** Autorise les travaux sans devis lorsque la situation est critique. */
export async function authorizeEmergency(
  missionId: string,
  reason: string,
): Promise<MissionStatusUpdate> {
  const { data } = await api.POST('/api/v1/missions/{id}/authorize-emergency', {
    params: { path: { id: missionId } },
    body: { reason },
  })
  return data ?? emptyResponse()
}

// ─── Suivi du déplacement ──────────────────────────────────────────────────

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

// ─── Compte rendu et clôture ───────────────────────────────────────────────

export interface CreateReportInput {
  summary: string
  checklist: ChecklistItem[]
}

export async function createServiceReport(
  missionId: string,
  input: CreateReportInput,
): Promise<ServiceReport> {
  const { data } = await api.POST('/api/v1/missions/{id}/report', {
    params: { path: { id: missionId } },
    body: input,
  })
  return data ?? emptyResponse()
}

export async function updateServiceReport(
  missionId: string,
  input: CreateReportInput,
): Promise<ServiceReport> {
  const { data } = await api.PUT('/api/v1/missions/{id}/report', {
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
