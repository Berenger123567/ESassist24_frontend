import { ApiError } from '@ea/api-client'
import type {
  LedgerEntryReason,
  LedgerEntryType,
  LedgerOwnerType,
  PaymentStatus,
  SubscriptionPlan,
  SubscriptionStatus,
} from './payments-api'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmé',
  FAILED: 'Échoué',
  CANCELLED: 'Annulé',
  REFUNDED: 'Remboursé',
}

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, string> = {
  PENDING: 'pending',
  CONFIRMED: 'certified',
  FAILED: 'refused',
  CANCELLED: 'suspended',
  REFUNDED: 'suspended',
}

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Actif',
  CANCELLED: 'Annulé',
  EXPIRED: 'Expiré',
}

export const SUBSCRIPTION_STATUS_TONES: Record<SubscriptionStatus, string> = {
  ACTIVE: 'certified',
  CANCELLED: 'suspended',
  EXPIRED: 'suspended',
}

export const SUBSCRIPTION_PLAN_VALUES: readonly SubscriptionPlan[] = ['PRO', 'PREMIUM']

export const SUBSCRIPTION_PLAN_LABELS: Record<SubscriptionPlan, string> = {
  PRO: 'Pro',
  PREMIUM: 'Premium',
}

export const LEDGER_ENTRY_TYPE_LABELS: Record<LedgerEntryType, string> = {
  DEBIT: 'Débit',
  CREDIT: 'Crédit',
}

export const LEDGER_ENTRY_TYPE_TONES: Record<LedgerEntryType, string> = {
  DEBIT: 'refused',
  CREDIT: 'certified',
}

export const LEDGER_ENTRY_REASON_LABELS: Record<LedgerEntryReason, string> = {
  PAYMENT: 'Paiement',
  COMMISSION: 'Commission',
  MATCHING_FEE: 'Frais de mise en relation',
  VERIFICATION_FEE: 'Frais de vérification',
  PAYOUT: 'Versement',
  REVERSAL: 'Contrepassation',
  SUBSCRIPTION: 'Abonnement',
  ADJUSTMENT: 'Ajustement',
}

export const LEDGER_OWNER_TYPE_LABELS: Record<LedgerOwnerType, string> = {
  USER: 'Compte client',
  PROFESSIONAL: 'Compte professionnel',
  PLATFORM: 'Compte plateforme',
  PROVIDER: 'Compte fournisseur',
}

function labelFor<T extends string>(
  labels: Record<T, string>,
  value: string | null | undefined,
  fallback: string,
): string {
  if (!value) return fallback
  return labels[value as T] ?? value
}

export function paymentStatusLabel(status: string | null | undefined): string {
  return labelFor(PAYMENT_STATUS_LABELS, status, 'Statut inconnu')
}

export function paymentStatusTone(status: string | null | undefined): string {
  return labelFor(PAYMENT_STATUS_TONES, status, 'pending')
}

export function subscriptionStatusLabel(status: string | null | undefined): string {
  return labelFor(SUBSCRIPTION_STATUS_LABELS, status, 'Statut inconnu')
}

export function subscriptionStatusTone(status: string | null | undefined): string {
  return labelFor(SUBSCRIPTION_STATUS_TONES, status, 'pending')
}

export function subscriptionPlanLabel(plan: string | null | undefined): string {
  return labelFor(SUBSCRIPTION_PLAN_LABELS, plan, 'Forfait inconnu')
}

export function ledgerEntryTypeLabel(type: string | null | undefined): string {
  return labelFor(LEDGER_ENTRY_TYPE_LABELS, type, 'Écriture')
}

export function ledgerEntryTypeTone(type: string | null | undefined): string {
  return labelFor(LEDGER_ENTRY_TYPE_TONES, type, 'pending')
}

export function ledgerEntryReasonLabel(reason: string | null | undefined): string {
  return labelFor(LEDGER_ENTRY_REASON_LABELS, reason, 'Mouvement')
}

export function ledgerOwnerTypeLabel(owner: string | null | undefined): string {
  return labelFor(LEDGER_OWNER_TYPE_LABELS, owner, 'Compte')
}

export function formatAmount(
  amountCents: number | null | undefined,
  currency: string | null | undefined,
): string {
  if (typeof amountCents !== 'number' || !Number.isFinite(amountCents)) {
    return 'Montant indisponible'
  }
  const code = currency?.trim() || 'FCFA'
  const value = amountCents / 100
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value)} ${code}`
  }
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return 'Date indisponible'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date indisponible'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

export function formatOptionalText(value: string | null | undefined): string {
  if (!value || value.trim().length === 0) return 'Non renseigné pour le moment'
  return value
}

export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message || fallback
  if (error instanceof Error) return error.message || fallback
  return fallback
}
