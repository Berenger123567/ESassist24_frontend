import { ApiError, api, idempotencyHeaders } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type Review = components['schemas']['ReviewResponseDto']
export type CreateReviewInput = components['schemas']['CreateReviewDto']
export type Claim = components['schemas']['ClaimResponseDto']
export type CreateClaimInput = components['schemas']['CreateClaimDto']
export type Guarantee = components['schemas']['GuaranteeResponseDto']
export type WarrantyRequest = components['schemas']['WarrantyRequestResponseDto']
export type CreateWarrantyRequestInput = components['schemas']['CreateWarrantyRequestDto']
export type Appeal = components['schemas']['AppealResponseDto']
export type CreateAppealInput = components['schemas']['CreateAppealAliasDto']

function dataOrThrow<T>(data: T | null | undefined): T {
  if (data == null) throw new ApiError('Réponse vide de l’API.', 'EMPTY_RESPONSE', 500)
  return data
}

export async function createMissionReview(
  missionId: string,
  input: CreateReviewInput,
): Promise<Review> {
  const { data } = await api.POST('/api/v1/missions/{id}/reviews', {
    params: { path: { id: missionId } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listProfessionalReviews(
  professionalId: string,
): Promise<{ data: Review[]; nextCursor: string | null }> {
  const { data } = await api.GET('/api/v1/professionals/{id}/reviews', {
    params: { path: { id: professionalId }, query: { limit: 20 } },
  })
  return { data: data?.data ?? [], nextCursor: data?.nextCursor ?? null }
}

export async function createClaim(input: CreateClaimInput): Promise<Claim> {
  const { data } = await api.POST('/api/v1/claims', {
    params: { header: idempotencyHeaders() },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listMyClaims(
  cursor?: string,
): Promise<{ data: Claim[]; nextCursor: string | null }> {
  const { data } = await api.GET('/api/v1/claims/mine', {
    params: { query: { limit: 20, cursor } },
  })
  return { data: data?.data ?? [], nextCursor: data?.nextCursor ?? null }
}

export async function getClaim(id: string): Promise<Claim> {
  const { data } = await api.GET('/api/v1/claims/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function getMissionWarranty(missionId: string): Promise<Guarantee> {
  const { data } = await api.GET('/api/v1/missions/{id}/warranty', {
    params: { path: { id: missionId } },
  })
  return dataOrThrow(data)
}

export async function requestWarranty(
  warrantyId: string,
  input: CreateWarrantyRequestInput,
): Promise<WarrantyRequest> {
  const { data } = await api.POST('/api/v1/warranties/{id}/requests', {
    params: { path: { id: warrantyId } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function createAppeal(input: CreateAppealInput): Promise<Appeal> {
  const { data } = await api.POST('/api/v1/appeals', {
    params: { header: idempotencyHeaders() },
    body: input,
  })
  return dataOrThrow(data)
}
