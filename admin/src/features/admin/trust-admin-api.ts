import { ApiError, createIdempotencyKey, idempotencyHeaders } from '@ea/api-client'
import { api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

type S = components['schemas']

export type FlaggedReviewPage = S['FlaggedReviewPageDto']
export type Review = S['ReviewResponseDto']
export type ModerateReviewInput = S['ModerateReviewDto']
export type ClaimPage = S['ClaimPageDto']
export type Claim = S['ClaimResponseDto']
export type ResolveClaimInput = S['ResolveClaimDto']
export type EscalateClaimInput = S['EscalateClaimDto']
export type SuspensionPage = S['SuspensionPageDto']
export type Suspension = S['SuspensionResponseDto']
export type AppealDecision = S['AppealDecisionResponseDto']
export type DecideAppealInput = S['DecideAppealDto']

type Page<T> = { data: T[]; nextCursor?: string | null }

function emptyResponse(): never {
  throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
}

function dataOrThrow<T>(value: T | undefined): T {
  if (value === undefined) return emptyResponse()
  return value
}

function pageOrThrow<T>(value: Page<T> | undefined): Page<T> {
  if (!value || !Array.isArray(value.data)) return emptyResponse()
  return value
}

export async function listFlaggedReviews(
  params: { cursor?: string; limit?: number } = {},
): Promise<FlaggedReviewPage> {
  const { data } = await api.GET('/api/v1/admin/reviews/flagged', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return pageOrThrow(data)
}

export async function moderateReview(
  id: string,
  input: ModerateReviewInput,
): Promise<Review> {
  const { data } = await api.POST('/api/v1/admin/reviews/{id}/moderate', {
    params: { path: { id } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listAdminClaims(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<ClaimPage> {
  const { data } = await api.GET('/api/v1/admin/claims', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        status: params.status as Claim['status'] | undefined,
      },
    },
  })
  return pageOrThrow(data)
}

export async function acknowledgeClaim(
  id: string,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<Claim> {
  const { data } = await api.POST('/api/v1/admin/claims/{id}/acknowledge', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
  })
  return dataOrThrow(data)
}

export async function resolveClaim(
  id: string,
  input: ResolveClaimInput,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<Claim> {
  const { data } = await api.POST('/api/v1/admin/claims/{id}/resolve', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
    body: input,
  })
  return dataOrThrow(data)
}

export async function escalateClaim(
  id: string,
  input: EscalateClaimInput,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<Claim> {
  const { data } = await api.POST('/api/v1/admin/claims/{id}/escalate', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listAdminSuspensions(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<SuspensionPage> {
  const { data } = await api.GET('/api/v1/admin/suspensions', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        status: params.status as Suspension['status'] | undefined,
      },
    },
  })
  return pageOrThrow(data)
}

export async function liftSuspension(id: string): Promise<Suspension> {
  const { data } = await api.POST('/api/v1/admin/suspensions/{id}/lift', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function decideAppeal(
  id: string,
  input: DecideAppealInput,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<AppealDecision> {
  const { data } = await api.POST('/api/v1/admin/appeals/{id}/decision', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
    body: input,
  })
  return dataOrThrow(data)
}
