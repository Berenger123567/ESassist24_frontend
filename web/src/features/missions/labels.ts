import type { MissionStatus } from './missions-api'
import type { QuoteStatus } from './closure-api'

/** Libellés d'affichage — les valeurs de référence restent celles du contrat. */

export const MISSION_STATUS_LABELS: Record<MissionStatus, string> = {
  ACCEPTED: 'Mission acceptée',
  CODE_VERIFIED: 'Arrivée vérifiée',
  PENDING_QUOTE: 'Devis attendu',
  WORK_AUTHORIZED: 'Travaux autorisés',
  COMPLETED: 'Intervention terminée',
  CLOSED: 'Clôturée',
  CANCELLED: 'Annulée',
}

export const MISSION_STATUS_TONES: Record<MissionStatus, string> = {
  ACCEPTED: 'pending',
  CODE_VERIFIED: 'verified',
  PENDING_QUOTE: 'pending',
  WORK_AUTHORIZED: 'verified',
  COMPLETED: 'certified',
  CLOSED: 'certified',
  CANCELLED: 'refused',
}

/** Prochaine action attendue, sans déduire de règle absente du contrat. */
export const MISSION_NEXT_STEPS: Record<MissionStatus, string> = {
  ACCEPTED:
    'Le professionnel génère un code d’arrivée à usage unique ; le client le saisit pour confirmer l’arrivée sur place.',
  CODE_VERIFIED:
    'Arrivée confirmée. Le professionnel prépare son devis, que le client devra accepter avant le début des travaux.',
  PENDING_QUOTE:
    'Le devis est en cours de préparation. Le client le reçoit dans la messagerie et doit l’accepter avant toute intervention.',
  WORK_AUTHORIZED:
    'Les travaux sont autorisés. Le professionnel dépose son compte rendu à la fin de l’intervention.',
  COMPLETED:
    'Intervention terminée. Le compte rendu est disponible et la mission peut être clôturée.',
  CLOSED: 'Mission clôturée : le dossier d’intervention est complet.',
  CANCELLED: 'Mission annulée. Aucune action n’est possible sur ce dossier.',
}

export function isMissionActive(status: MissionStatus): boolean {
  return status !== 'COMPLETED' && status !== 'CLOSED' && status !== 'CANCELLED'
}

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: 'Brouillon',
  SUBMITTED: 'En attente de validation',
  ACCEPTED: 'Accepté',
  REJECTED: 'Refusé',
  EXPIRED: 'Expiré',
  SUPERSEDED: 'Remplacé',
}

export const QUOTE_STATUS_TONES: Record<QuoteStatus, string> = {
  DRAFT: 'pending',
  SUBMITTED: 'pending',
  ACCEPTED: 'certified',
  REJECTED: 'refused',
  EXPIRED: 'suspended',
  SUPERSEDED: 'suspended',
}

/** Le contrat nomme les montants en centimes ; l'affichage reste en XOF. */
export function formatMoney(cents: number, currency: string): string {
  const amount = cents / 100
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${amount.toFixed(0)} ${currency}`
  }
}
