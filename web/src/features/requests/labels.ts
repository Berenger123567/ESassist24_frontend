import type {
  AvailabilityStatus,
  Reputation,
  Review,
  ServiceRequestStatus,
  ServiceRequestType,
  ServiceRequestUrgency,
} from './requests-api'

export const REQUEST_TYPE_LABELS: Record<ServiceRequestType, string> = {
  ELECTRICAL_FAILURE: 'Panne électrique',
  GENERATOR_FAILURE: 'Panne du groupe électrogène',
  SOLAR_FAILURE: 'Panne de l’installation solaire',
  PANEL_FAILURE: 'Panne du tableau électrique',
  OTHER: 'Autre demande de panne',
}

export const URGENCY_LABELS: Record<ServiceRequestUrgency, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  CRITICAL: 'Critique',
}

export const REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Demande ouverte',
  MATCHED: 'Proposition en cours',
  ACCEPTED: 'Mission attribuée',
  CANCELLED: 'Demande annulée',
  COMPLETED: 'Intervention terminée',
}

export const REQUEST_STATUS_TONES: Record<ServiceRequestStatus, string> = {
  OPEN: 'pending',
  MATCHED: 'pending',
  ACCEPTED: 'verified',
  CANCELLED: 'refused',
  COMPLETED: 'certified',
}

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  AVAILABLE: 'Disponible',
  BUSY: 'Occupé',
  UNAVAILABLE: 'Indisponible',
}

export const REPUTATION_LEVEL_LABELS: Record<Reputation['level'], string> = {
  BRONZE: 'Bronze',
  ARGENT: 'Argent',
  OR: 'Or',
  PLATINE: 'Platine',
}

export const REVIEW_STATUS_LABELS: Record<Review['status'], string> = {
  PENDING: 'En attente de modération',
  PUBLISHED: 'Publié',
  SUSPICIOUS: 'À vérifier',
  REJECTED: 'Refusé',
  CONTESTED: 'Contesté',
}

export const PROPOSAL_STATUS_LABELS = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
} as const

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function formatDay(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(new Date(value))
}

export function formatDistance(meters: number | null | undefined): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters)) return ''
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export function formatScore(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}
