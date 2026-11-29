import { api } from '../../lib/api/client'
import type { components, paths } from '../../lib/api/schema'
import { ApiError, createIdempotencyKey, idempotencyHeaders } from '@ea/api-client'

export type Review = components['schemas']['ReviewResponseDto']
export type ReviewReply = components['schemas']['ReviewReplyResponseDto']
export type ReviewContest = components['schemas']['ReviewContestResponseDto']
export type ReviewPageData = components['schemas']['ReviewPageDto']
export type Reputation = components['schemas']['ReputationResponseDto']
export type Claim = components['schemas']['ClaimResponseDto']
export type ClaimPageData = components['schemas']['ClaimPageDto']
export type Guarantee = components['schemas']['GuaranteeResponseDto']
export type WarrantyRequest = components['schemas']['WarrantyRequestResponseDto']
export type Appeal = components['schemas']['AppealResponseDto']
export type CreateReviewInput = components['schemas']['CreateReviewDto']
export type CreateReviewReplyInput = components['schemas']['CreateReviewReplyDto']
export type CreateReviewContestInput = components['schemas']['CreateReviewContestDto']
export type CreateClaimInput = components['schemas']['CreateClaimDto']
export type CreateWarrantyRequestInput = components['schemas']['CreateWarrantyRequestDto']
export type CreateAppealInput = components['schemas']['CreateAppealAliasDto']
export type ReviewQuery = NonNullable<
  paths['/api/v1/professionals/{id}/reviews']['get']['parameters']['query']
>
export type ClaimQuery = NonNullable<
  paths['/api/v1/claims/mine']['get']['parameters']['query']
>

const PAGE_LIMIT = 20

function dataOrThrow<T>(data: T | null | undefined): T {
  if (data == null) {
    throw new ApiError('Réponse vide de l’API', 'EMPTY_RESPONSE', 500)
  }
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
  params: ReviewQuery = {},
): Promise<{ data: Review[]; nextCursor: string | null }> {
  const { data } = await api.GET('/api/v1/professionals/{id}/reviews', {
    params: {
      path: { id: professionalId },
      query: { limit: params.limit ?? PAGE_LIMIT, cursor: params.cursor },
    },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
}

export async function respondToReview(
  reviewId: string,
  input: CreateReviewReplyInput,
): Promise<ReviewReply> {
  const { data } = await api.POST('/api/v1/reviews/{id}/response', {
    params: { path: { id: reviewId } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function contestReview(
  reviewId: string,
  input: CreateReviewContestInput,
): Promise<ReviewContest> {
  const { data } = await api.POST('/api/v1/reviews/{id}/contest', {
    params: { path: { id: reviewId } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function getProfessionalReputation(professionalId: string): Promise<Reputation> {
  const { data } = await api.GET('/api/v1/professionals/{id}/reputation', {
    params: { path: { id: professionalId } },
  })
  return dataOrThrow(data)
}

export async function createClaim(input: CreateClaimInput): Promise<Claim> {
  const { data } = await api.POST('/api/v1/claims', {
    params: { header: idempotencyHeaders(createIdempotencyKey()) },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listMyClaims(
  params: ClaimQuery = {},
): Promise<{ data: Claim[]; nextCursor: string | null }> {
  const { data } = await api.GET('/api/v1/claims/mine', {
    params: {
      query: {
        limit: params.limit ?? PAGE_LIMIT,
        cursor: params.cursor,
        status: params.status,
        slaBreached: params.slaBreached,
      },
    },
  })
  return {
    data: data?.data ?? [],
    nextCursor: data?.nextCursor ?? null,
  }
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
    params: { header: idempotencyHeaders(createIdempotencyKey()) },
    body: input,
  })
  return dataOrThrow(data)
}
