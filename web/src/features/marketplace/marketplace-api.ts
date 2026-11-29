/**
 * Étape 5 — demandes de panne, propositions et annuaire professionnel.
 *
 * Aucune règle métier ici : le contrat OpenAPI (v1.1.0, `backend/docs/openapi.json`)
 * fait foi pour les statuts, les transitions et les erreurs. Ce module ne fait que
 * transporter et nommer les types générés.
 */

import { api } from '../../lib/api/client'
import type { components, paths } from '../../lib/api/schema'

export type ServiceRequest = components['schemas']['ServiceRequestResponseDto']
export type ServiceRequestType = ServiceRequest['type']
export type ServiceRequestUrgency = ServiceRequest['urgency']
export type ServiceRequestStatus = ServiceRequest['status']
export type Proposal = components['schemas']['ProposalResponseDto']
export type PublicProfessional = components['schemas']['PublicProfessionalProfileDto']
export type Favorite = components['schemas']['FavoriteResponseDto']
export type Mission = components['schemas']['MissionResponseDto']

type SearchQuery = NonNullable<
  paths['/api/v1/professionals/search']['get']['parameters']['query']
>
export type SpecialtyCode = NonNullable<SearchQuery['specialtyCode']>

const PAGE_LIMIT = 20

function emptyResponse(): never {
  throw new Error('EMPTY_RESPONSE')
}

// ─── Demandes de panne (C-04 → C-06) ───────────────────────────────────────

export interface ServiceRequestPage {
  data: ServiceRequest[]
  nextCursor: string | null
}

export async function createServiceRequest(input: {
  type: ServiceRequestType
  urgency: ServiceRequestUrgency
  zoneId: string
  description: string
  photoDocumentIds?: string[]
}): Promise<ServiceRequest> {
  const { data } = await api.POST('/api/v1/service-requests', { body: input })
  return data ?? emptyResponse()
}

export async function listMyServiceRequests(
  cursor?: string,
): Promise<ServiceRequestPage> {
  const { data } = await api.GET('/api/v1/service-requests/mine', {
    params: { query: { limit: PAGE_LIMIT, cursor } },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
}

export async function getServiceRequest(id: string): Promise<ServiceRequest> {
  const { data } = await api.GET('/api/v1/service-requests/{id}', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function cancelServiceRequest(id: string): Promise<ServiceRequest> {
  const { data } = await api.POST('/api/v1/service-requests/{id}/cancel', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function listProposals(requestId: string): Promise<Proposal[]> {
  const { data } = await api.GET('/api/v1/service-requests/{id}/proposals', {
    params: { path: { id: requestId } },
  })
  return data?.data ?? []
}

/**
 * Accepte une proposition et crée la mission. Le contrat ne déclare pas
 * `Idempotency-Key` sur cette route : la protection contre le double appui
 * reste locale (bouton désactivé) tant que le backend ne l'expose pas.
 */
export async function acceptProposal(proposalId: string): Promise<Mission> {
  const { data } = await api.POST('/api/v1/proposals/{id}/accept', {
    params: { path: { id: proposalId } },
  })
  return data ?? emptyResponse()
}

// ─── Annuaire et favoris (C-07 → C-08) ─────────────────────────────────────

export async function searchProfessionals(params: {
  lat: number
  lng: number
  radiusKm: number
  specialtyCode?: SpecialtyCode
  availableOnly?: boolean
}): Promise<PublicProfessional[]> {
  const { data } = await api.GET('/api/v1/professionals/search', {
    params: { query: { ...params, limit: 50 } },
  })
  return data?.data ?? []
}

export async function getPublicProfessional(id: string): Promise<PublicProfessional> {
  const { data } = await api.GET('/api/v1/professionals/{id}/public', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function listFavoriteProfessionals(): Promise<Favorite[]> {
  const { data } = await api.GET('/api/v1/professionals/favorites', {})
  return data?.data ?? []
}

export async function addFavorite(id: string): Promise<void> {
  await api.POST('/api/v1/professionals/{id}/favorite', {
    params: { path: { id } },
  })
}

export async function removeFavorite(id: string): Promise<void> {
  await api.DELETE('/api/v1/professionals/{id}/favorite', {
    params: { path: { id } },
  })
}
