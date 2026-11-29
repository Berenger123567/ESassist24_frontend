import type {
  Proposal,
  ServiceRequestStatus,
  ServiceRequestType,
  ServiceRequestUrgency,
} from './marketplace-api'

/** Libellés d'affichage — les valeurs de référence restent celles du contrat. */

export const REQUEST_TYPE_LABELS: Record<ServiceRequestType, string> = {
  ELECTRICAL_FAILURE: 'Panne électrique',
  GENERATOR_FAILURE: 'Groupe électrogène',
  SOLAR_FAILURE: 'Installation solaire',
  PANEL_FAILURE: 'Tableau électrique',
  OTHER: 'Autre panne',
}

export const URGENCY_LABELS: Record<ServiceRequestUrgency, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
  CRITICAL: 'Critique',
}

export const REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  OPEN: 'Ouverte',
  MATCHED: 'Professionnel proposé',
  ACCEPTED: 'Attribuée',
  CANCELLED: 'Annulée',
  COMPLETED: 'Terminée',
}

export const REQUEST_STATUS_TONES: Record<ServiceRequestStatus, string> = {
  OPEN: 'pending',
  MATCHED: 'pending',
  ACCEPTED: 'verified',
  CANCELLED: 'suspended',
  COMPLETED: 'verified',
}

export const AVAILABILITY_LABELS: Record<string, string> = {
  AVAILABLE: 'Disponible',
  BUSY: 'Occupé',
  UNAVAILABLE: 'Indisponible',
}

export const PROPOSAL_STATUS_LABELS: Record<Proposal['status'], string> = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
}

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
  if (typeof meters !== 'number') return ''
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}
