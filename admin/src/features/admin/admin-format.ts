import type {
  AuditLog,
  EvaluationAssignmentStatus,
  ProfessionalCertification,
  VerificationDocument,
  VerificationStatus,
} from './admin-api'

const DASH = '—'

export function formatDate(value: string | null | undefined, time = false): string {
  if (!value) return DASH
  const parsed = Date.parse(value)
  if (!Number.isFinite(parsed)) return DASH
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: time ? 'medium' : 'short',
    timeStyle: time ? 'short' : undefined,
  }).format(new Date(parsed))
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DASH
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatRate(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DASH
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value * 100)} %`
}

export function formatJson(value: unknown): string {
  if (value === null || value === undefined) return DASH
  const serialized = JSON.stringify(value, null, 2)
  return serialized ?? DASH
}

export function verificationStatusLabel(status: VerificationStatus | string): string {
  const labels: Record<string, string> = {
    PENDING: 'En attente',
    VERIFIED: 'Vérifié',
    CERTIFIED: 'Certifié',
    SUSPENDED: 'Suspendu',
    REFUSED: 'Refusé',
  }
  return labels[status] ?? status
}

export function verificationStatusTone(status: VerificationStatus | string): string {
  const tones: Record<string, string> = {
    PENDING: 'pending',
    VERIFIED: 'verified',
    CERTIFIED: 'certified',
    REFUSED: 'refused',
    SUSPENDED: 'suspended',
  }
  return tones[status] ?? 'pending'
}

export function documentStatusLabel(status: VerificationDocument['status']): string {
  const labels: Record<VerificationDocument['status'], string> = {
    PENDING: 'En attente',
    SUBMITTED: 'Déposé',
    APPROVED: 'Approuvé',
    REJECTED: 'Rejeté',
    EXPIRED: 'Expiré',
    ARCHIVED: 'Archivé',
  }
  return labels[status] ?? status
}

export function evaluationStatusLabel(status: EvaluationAssignmentStatus | string): string {
  const labels: Record<string, string> = {
    ASSIGNED: 'Assignée',
    IN_PROGRESS: 'En cours',
    SUBMITTED: 'Soumise',
  }
  return labels[status] ?? status
}

export function auditResultLabel(result: AuditLog['result']): string {
  return result === 'SUCCESS' ? 'Réussi' : 'Refusé'
}

export function certificationBadgeLabel(certification: ProfessionalCertification | null): string {
  if (!certification) return 'Non disponible'
  if (certification.badge?.label) return certification.badge.label
  if (certification.label) return certification.label
  if (certification.status === 'CERTIFIED') return 'Certifié'
  return DASH
}

export function daysLabel(days: number): string {
  if (days < 0) return `Expiré depuis ${Math.abs(days)} jour(s)`
  if (days === 0) return 'Expire aujourd’hui'
  if (days === 1) return 'Expire demain'
  return `Expire dans ${days} jour(s)`
}
