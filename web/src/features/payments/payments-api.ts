import { ApiError, createIdempotencyKey, idempotencyHeaders } from '@ea/api-client'
import { api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

export type PaymentIntent = components['schemas']['PaymentIntentResponseDto']
export type PaymentConfirmation = components['schemas']['PaymentConfirmationResponseDto']
export type PaymentStatus = PaymentIntent['status']
export type CreatePaymentInput = components['schemas']['CreatePaymentAliasDto']
export type Subscription = components['schemas']['SubscriptionResponseDto']
export type SubscriptionPage = components['schemas']['SubscriptionPageDto']
export type SubscriptionPlan = Subscription['plan']
export type SubscriptionStatus = Subscription['status']
export type CreateSubscriptionInput = components['schemas']['CreateSubscriptionDto']
export type SubscriptionCheckout = components['schemas']['SubscriptionCheckoutResponseDto']
export type CancelSubscriptionInput = components['schemas']['CancelSubscriptionDto']
export type LedgerAccount = components['schemas']['LedgerAccountResponseDto']
export type LedgerEntry = components['schemas']['LedgerEntryResponseDto']
export type LedgerEntryPage = components['schemas']['LedgerEntryPageDto']
export type LedgerEntryType = LedgerEntry['entryType']
export type LedgerEntryReason = LedgerEntry['reason']
export type LedgerOwnerType = LedgerAccount['ownerType']

export interface PageParams {
  cursor?: string
  limit?: number
}

function emptyResponse(): never {
  throw new ApiError('Réponse vide du serveur.', 'EMPTY_RESPONSE', 0)
}

function paymentHeaders(): { 'idempotency-key': string } {
  return idempotencyHeaders(createIdempotencyKey())
}

export async function createMissionPaymentIntent(missionId: string): Promise<PaymentIntent> {
  const { data } = await api.POST('/api/v1/payments/missions/{id}/intent', {
    params: { path: { id: missionId }, header: paymentHeaders() },
  })
  return data ?? emptyResponse()
}

export async function createPayment(input: CreatePaymentInput): Promise<PaymentIntent> {
  const { data } = await api.POST('/api/v1/payments', {
    params: { header: paymentHeaders() },
    body: input,
  })
  return data ?? emptyResponse()
}

export async function getPayment(id: string): Promise<PaymentIntent> {
  const { data } = await api.GET('/api/v1/payments/{id}', {
    params: { path: { id } },
  })
  return data ?? emptyResponse()
}

export async function confirmPayment(id: string): Promise<PaymentConfirmation> {
  const { data } = await api.POST('/api/v1/payments/{id}/confirm', {
    params: { path: { id }, header: paymentHeaders() },
  })
  return data ?? emptyResponse()
}

export async function getMyLedgerAccounts(): Promise<LedgerAccount[]> {
  const { data } = await api.GET('/api/v1/ledger/me')
  return data ?? emptyResponse()
}

export async function getMyLedgerEntries(params: PageParams = {}): Promise<LedgerEntryPage> {
  const { data } = await api.GET('/api/v1/ledger/me/entries', {
    params: { query: params },
  })
  return data ?? emptyResponse()
}

export async function listMySubscriptions(params: PageParams = {}): Promise<SubscriptionPage> {
  const { data } = await api.GET('/api/v1/subscriptions/mine', {
    params: { query: params },
  })
  return data ?? emptyResponse()
}

export async function subscribe(input: CreateSubscriptionInput): Promise<SubscriptionCheckout> {
  const { data } = await api.POST('/api/v1/subscriptions', {
    body: input,
  })
  return data ?? emptyResponse()
}

export async function cancelSubscription(
  id: string,
  input: CancelSubscriptionInput,
): Promise<Subscription> {
  const { data } = await api.POST('/api/v1/subscriptions/{id}/cancel', {
    params: { path: { id } },
    body: input,
  })
  return data ?? emptyResponse()
}
