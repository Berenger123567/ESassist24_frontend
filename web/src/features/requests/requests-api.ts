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
export type Availability = components['schemas']['AvailabilityResponseDto']
export type AvailabilityStatus = components['schemas']['UpdateAvailabilityDto']['status']
export type RequestStatus = components['schemas']['RequestStatusResponseDto']
export type Review = components['schemas']['ReviewResponseDto']
export type Reputation = components['schemas']['ReputationResponseDto']

type SearchQuery = NonNullable<
  paths['/api/v1/professionals/search']['get']['parameters']['query']
>
export type SpecialtyCode = NonNullable<SearchQuery['specialtyCode']>

const PAGE_LIMIT = 20

function emptyResponse(): never {
  throw new Error('EMPTY_RESPONSE')
}

export interface RequestPage {
  data: ServiceRequest[]
  nextCursor: string | null
}

export interface CreateRequestInput {
  type: ServiceRequestType
  urgency: ServiceRequestUrgency
  zoneId: string
  description: string
  photoDocumentIds?: string[]
}

export async function createRequest(input: CreateRequestInput): Promise<ServiceRequest> {
  const { data } = await api.POST('/api/v1/service-requests', { body: input })
  return data ?? emptyResponse()
}

export async function listMyRequests(cursor?: string): Promise<RequestPage> {
  const { data } = await api.GET('/api/v1/service-requests/mine', {
    params: { query: { limit: PAGE_LIMIT, cursor } },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
}

export async function getRequest(id: string): Promise<ServiceRequest> {
  const { data } = await api.GET('/api/v1/service-requests/{id}', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function cancelRequest(id: string): Promise<ServiceRequest> {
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

export async function acceptProposal(proposalId: string): Promise<Mission> {
  const { data } = await api.POST('/api/v1/proposals/{id}/accept', {
    params: { path: { id: proposalId } },
  })
  return data ?? emptyResponse()
}

export async function listProRequests(cursor?: string): Promise<RequestPage> {
  const { data } = await api.GET('/api/v1/pro/requests', {
    params: { query: { limit: PAGE_LIMIT, cursor } },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
}

export async function acceptProRequest(requestId: string): Promise<Mission> {
  const { data } = await api.POST('/api/v1/pro/requests/{id}/accept', {
    params: { path: { id: requestId } },
  })
  return data ?? emptyResponse()
}

export async function declineProRequest(requestId: string, reason: string): Promise<RequestStatus> {
  const { data } = await api.POST('/api/v1/pro/requests/{id}/decline', {
    params: { path: { id: requestId } },
    body: { reason },
  })
  return data ?? emptyResponse()
}

export async function updateAvailability(input: {
  status: AvailabilityStatus
  availableFrom?: string | null
  availableUntil?: string | null
}): Promise<Availability> {
  const { data } = await api.PATCH('/api/v1/pro/availability', { body: input })
  return data ?? emptyResponse()
}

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

export async function listProfessionalReviews(
  id: string,
  cursor?: string,
): Promise<{ data: Review[]; nextCursor: string | null }> {
  const { data } = await api.GET('/api/v1/professionals/{id}/reviews', {
    params: { path: { id }, query: { limit: PAGE_LIMIT, cursor } },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
}

export async function getProfessionalReputation(id: string): Promise<Reputation> {
  const { data } = await api.GET('/api/v1/professionals/{id}/reputation', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}
