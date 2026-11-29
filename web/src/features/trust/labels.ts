import type { CreateReviewInput } from './trust-api'
import type { Appeal, Claim, Guarantee, Review } from './trust-api'

type ClaimStatus = Claim['status']
type ReviewStatus = Review['status']
type GuaranteeStatus = Guarantee['status']
type AppealStatus = Appeal['status']
type ContestStatus = NonNullable<Review['contest']>['status']
type SuspensionStatus = 'ACTIVE' | 'APPEALED' | 'LIFTED' | 'REJECTED'

export type TrustTone = 'pending' | 'verified' | 'certified' | 'suspended' | 'refused'
export type ReviewCriterionKey = Exclude<keyof CreateReviewInput, 'comment'>

export const REVIEW_CRITERIA: readonly { key: ReviewCriterionKey; label: string }[] = [
  { key: 'quality', label: 'Qualité de l’intervention' },
  { key: 'timeliness', label: 'Ponctualité' },
  { key: 'behaviour', label: 'Comportement' },
  { key: 'quoteCompliance', label: 'Respect du devis' },
  { key: 'safety', label: 'Sécurité' },
]

export const CLAIM_MOTIFS = [
  'Intervention non effectuée',
  'Retard d’intervention',
  'Travaux non conformes',
  'Montant contesté',
  'Dommage matériel',
  'Comportement inadapté',
  'Autre',
] as const

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  OPEN: 'Ouverte',
  ACKNOWLEDGED: 'Accusée réception',
  INVESTIGATING: 'En cours d’instruction',
  ESCALATED: 'Escaladée',
  RESOLVED: 'Résolue',
  REJECTED: 'Rejetée',
}

export const CLAIM_STATUS_TONES: Record<ClaimStatus, TrustTone> = {
  OPEN: 'pending',
  ACKNOWLEDGED: 'verified',
  INVESTIGATING: 'pending',
  ESCALATED: 'suspended',
  RESOLVED: 'certified',
  REJECTED: 'refused',
}

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  PENDING: 'En attente de modération',
  PUBLISHED: 'Publié',
  SUSPICIOUS: 'À vérifier',
  REJECTED: 'Refusé',
  CONTESTED: 'Contesté',
}

export const REVIEW_STATUS_TONES: Record<ReviewStatus, TrustTone> = {
  PENDING: 'pending',
  PUBLISHED: 'certified',
  SUSPICIOUS: 'suspended',
  REJECTED: 'refused',
  CONTESTED: 'pending',
}

export const WARRANTY_STATUS_LABELS: Record<GuaranteeStatus, string> = {
  ACTIVE: 'Active',
  CLAIMED: 'En cours d’intervention',
  EXPIRED: 'Expirée',
  VOID: 'Annulée',
}

export const WARRANTY_STATUS_TONES: Record<GuaranteeStatus, TrustTone> = {
  ACTIVE: 'certified',
  CLAIMED: 'pending',
  EXPIRED: 'suspended',
  VOID: 'refused',
}

export const SUSPENSION_STATUS_LABELS: Record<SuspensionStatus, string> = {
  ACTIVE: 'Active',
  APPEALED: 'Appel en cours',
  LIFTED: 'Levée',
  REJECTED: 'Maintenue',
}

export const SUSPENSION_STATUS_TONES: Record<SuspensionStatus, TrustTone> = {
  ACTIVE: 'refused',
  APPEALED: 'pending',
  LIFTED: 'certified',
  REJECTED: 'refused',
}

export const APPEAL_STATUS_LABELS: Record<AppealStatus | ContestStatus, string> = {
  PENDING: 'En attente d’examen',
  ACCEPTED: 'Accepté',
  REJECTED: 'Rejeté',
}

export const APPEAL_STATUS_TONES: Record<AppealStatus | ContestStatus, TrustTone> = {
  PENDING: 'pending',
  ACCEPTED: 'certified',
  REJECTED: 'refused',
}

export function trustLabel<T extends string>(
  labels: Readonly<Record<T, string>>,
  value: string | null | undefined,
): string {
  if (!value) return 'Statut inconnu'
  return (labels as Readonly<Record<string, string>>)[value] ?? 'Statut inconnu'
}

export function trustTone<T extends string>(
  tones: Readonly<Record<T, TrustTone>>,
  value: string | null | undefined,
): TrustTone {
  if (!value) return 'pending'
  return (tones as Readonly<Record<string, TrustTone>>)[value] ?? 'pending'
}

export function claimStatusLabel(status: string | null | undefined): string {
  return trustLabel(CLAIM_STATUS_LABELS, status)
}

export function claimStatusTone(status: string | null | undefined): TrustTone {
  return trustTone(CLAIM_STATUS_TONES, status)
}

export function reviewStatusLabel(status: string | null | undefined): string {
  return trustLabel(REVIEW_STATUS_LABELS, status)
}

export function reviewStatusTone(status: string | null | undefined): TrustTone {
  return trustTone(REVIEW_STATUS_TONES, status)
}

export function warrantyStatusLabel(status: string | null | undefined): string {
  return trustLabel(WARRANTY_STATUS_LABELS, status)
}

export function warrantyStatusTone(status: string | null | undefined): TrustTone {
  return trustTone(WARRANTY_STATUS_TONES, status)
}

export function suspensionStatusLabel(status: string | null | undefined): string {
  return trustLabel(SUSPENSION_STATUS_LABELS, status)
}

export function suspensionStatusTone(status: string | null | undefined): TrustTone {
  return trustTone(SUSPENSION_STATUS_TONES, status)
}

export function appealStatusLabel(status: string | null | undefined): string {
  return trustLabel(APPEAL_STATUS_LABELS, status)
}

export function appealStatusTone(status: string | null | undefined): TrustTone {
  return trustTone(APPEAL_STATUS_TONES, status)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(date)
}
