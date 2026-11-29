import { ApiError, createIdempotencyKey, idempotencyHeaders } from '@ea/api-client'
import { api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

type S = components['schemas']

export type AdminPayment = S['PaymentResponseDto']
export type PaymentPage = S['PaymentPageDto']
export type ReconciliationReport = S['ReconciliationReportResponseDto']
export type CommissionRule = S['CommissionRuleResponseDto']
export type CommissionRulePage = S['CommissionRulePageDto']
export type CommissionRuleInput = S['UpsertCommissionRuleDto']
export type AdminSubscription = S['SubscriptionResponseDto']
export type SubscriptionPage = S['SubscriptionPageDto']
export type AdminGuarantee = S['GuaranteeResponseDto']
export type GuaranteePage = S['GuaranteePageDto']

type Page<T> = { data: T[]; nextCursor?: string | null }

type CommissionRulePut = (
  path: '/api/v1/admin/commission-rules',
  options: {
    params: { header: ReturnType<typeof idempotencyHeaders> }
    body: CommissionRuleInput
  },
) => Promise<{ data?: CommissionRule }>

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

export async function listAdminPayments(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<PaymentPage> {
  const { data } = await api.GET('/api/v1/admin/payments', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        status: params.status as AdminPayment['status'] | undefined,
      },
    },
  })
  return pageOrThrow(data)
}

export async function getAdminReconciliation(): Promise<ReconciliationReport[]> {
  const { data } = await api.GET('/api/v1/admin/reconciliations', {})
  return dataOrThrow(data)
}

export async function listCommissionRules(
  params: { cursor?: string; limit?: number } = {},
): Promise<CommissionRulePage> {
  void params
  const { data } = await api.GET('/api/v1/admin/commission-rules', {})
  return pageOrThrow(data)
}

export async function upsertCommissionRule(
  input: CommissionRuleInput,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<CommissionRule> {
  const put = api.PUT as unknown as CommissionRulePut
  const { data } = await put('/api/v1/admin/commission-rules', {
    params: { header: idempotencyHeaders(idempotencyKey) },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listAdminSubscriptions(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<SubscriptionPage> {
  const { data } = await api.GET('/api/v1/admin/subscriptions', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return pageOrThrow(data)
}

export async function listAdminGuarantees(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<GuaranteePage> {
  const { data } = await api.GET('/api/v1/admin/guarantees', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        status: params.status as AdminGuarantee['status'] | undefined,
      },
    },
  })
  return pageOrThrow(data)
}
