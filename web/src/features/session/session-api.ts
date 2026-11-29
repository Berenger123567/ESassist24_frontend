/**
 * Appels d'authentification et de profil — contrat OpenAPI uniquement.
 *
 * Les règles (durée du code, tentatives, rotation du refresh) appartiennent au
 * serveur. Le client se contente de transmettre et d'afficher ses réponses.
 */

import { API_BASE_URL, ApiError, api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'
import { getCsrfToken, getDeviceId } from './token-store'

export type AuthTokens = components['schemas']['AuthTokensDto']
export type Me = components['schemas']['MeResponseDto']
export type Zone = components['schemas']['ZoneDto']
export type RequestOtpResult = components['schemas']['RequestOtpResponseDto']

function baseHeaders(): { 'user-agent': string; 'x-client-platform': string } {
  return {
    // Le navigateur ignore User-Agent : l'en-tête est requis par le contrat
    // mais ne peut pas être forgé côté client. Voir la note de contrat.
    'user-agent': typeof navigator === 'undefined' ? 'web' : navigator.userAgent,
    'x-client-platform': 'web',
  }
}

function deviceHeaders(): {
  'user-agent': string
  'x-client-platform': string
  'x-device-id': string
} {
  return { ...baseHeaders(), 'x-device-id': getDeviceId() }
}

export type OtpChannel = 'SMS' | 'WHATSAPP'

export async function requestOtp(
  phone: string,
  channel: OtpChannel = 'WHATSAPP',
): Promise<RequestOtpResult> {
  const { data } = await api.POST('/api/v1/auth/otp/request', {
    params: { header: baseHeaders() },
    // Décision produit : SMS et WhatsApp sont disponibles, WhatsApp par défaut.
    body: { phone, channel, deviceId: getDeviceId() },
  })

  return data ?? emptyResponse()
}

export async function verifyOtp(phone: string, code: string): Promise<AuthTokens> {
  const { data } = await api.POST('/api/v1/auth/otp/verify', {
    params: { header: deviceHeaders() },
    body: { phone, code, deviceId: getDeviceId() },
  })

  return data ?? emptyResponse()
}

export async function refreshSession(): Promise<AuthTokens> {
  const csrfToken = getCsrfToken()
  if (!csrfToken) {
    throw new ApiError('Aucun jeton de renouvellement disponible.', 'NO_CSRF_TOKEN', 401)
  }

  const { data } = await api.POST('/api/v1/auth/refresh', {
    params: {
      header: { ...deviceHeaders(), 'x-csrf-token': csrfToken },
    },
    body: { deviceId: getDeviceId() },
  })

  return data ?? emptyResponse()
}

export async function logoutSession(): Promise<void> {
  await api.POST('/api/v1/auth/logout', {})
}

export async function getMe(): Promise<Me> {
  const { data } = await api.GET('/api/v1/me', {})
  return data ?? emptyResponse()
}

export async function updateProfile(input: {
  firstName: string
  lastName: string
  zoneId: string
}): Promise<Me> {
  const { data } = await api.PUT('/api/v1/me/profile', { body: input })
  return data ?? emptyResponse()
}

export async function listZones(query: string): Promise<Zone[]> {
  // Le contrat plafonne une page à 50 éléments ; on parcourt les pages pour
  // exposer les 77 communes du référentiel, pas seulement les 50 premières.
  const zones: Zone[] = []
  let cursor: string | undefined

  for (let page = 0; page < 20; page += 1) {
    const { data } = await api.GET('/api/v1/zones', {
      params: { query: { limit: 50, q: query.trim() || undefined, cursor } },
    })
    zones.push(...(data?.data ?? []))
    cursor = data?.nextCursor ?? undefined
    if (!cursor) break
  }

  return zones
}

export type LegalDocumentType = components['schemas']['LegalDocumentResponseDto']['type']
export type LegalDocument = components['schemas']['LegalDocumentResponseDto']
export type LegalConsentItem = components['schemas']['LegalConsentItemDto']
export type LegalConsent = components['schemas']['LegalConsentResponseDto']
export type DataRequest = components['schemas']['DataRequestResponseDto']
export type DataRequestInput = components['schemas']['CreateDataRequestDto']

export const LEGAL_DOCUMENT_TYPES: LegalDocumentType[] = ['TERMS', 'PRIVACY', 'GEO_CONSENT']

export async function getLatestLegalDocument(type: LegalDocumentType): Promise<LegalDocument> {
  const { data } = await api.GET('/api/v1/legal/documents/{type}/latest', {
    params: { path: { type } },
  })
  return data ?? emptyResponse()
}

export async function acceptLegalConsents(documents: LegalConsentItem[]): Promise<LegalConsent[]> {
  const { data } = await api.POST('/api/v1/legal/consents', { body: { documents } })
  return data ?? []
}

export async function listMyLegalConsents(): Promise<LegalConsent[]> {
  const { data } = await api.GET('/api/v1/legal/consents/mine', {})
  return data ?? []
}

export async function createDataRequest(input: DataRequestInput): Promise<DataRequest> {
  const { data } = await api.POST('/api/v1/me/data-requests', { body: input })
  return data ?? emptyResponse()
}

// ─── Étape 2 — Dossier professionnel ────────────────────────────────────────

export type Specialty = components['schemas']['SpecialtyDto']
export type ProfessionalProfile = components['schemas']['ProfessionalProfileResponseDto']
export type DocumentDto = components['schemas']['DocumentDto']
export type DocumentUploadUrl = components['schemas']['DocumentUploadUrlResponseDto']
export type CertificationSummary = components['schemas']['CertificationSummaryDto']
export type ExpiringDocument = components['schemas']['ExpiringDocumentDto']
export type DocumentType = components['schemas']['CreateDocumentUploadUrlDto']['type']
export type DocumentContentType = components['schemas']['CreateDocumentUploadUrlDto']['contentType']

export async function listSpecialties(): Promise<Specialty[]> {
  const { data } = await api.GET('/api/v1/specialties', {})
  return data?.data ?? []
}

export async function getProfessionalProfile(): Promise<ProfessionalProfile | null> {
  try {
    const { data } = await api.GET('/api/v1/professionals/me', {})
    return data ?? null
  } catch (error) {
    // Le middleware transforme tout statut non-2xx en ApiError : un dossier pas
    // encore créé est un 404 attendu, pas une panne.
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function updateProfessionalProfile(input: {
  specialtyIds: string[]
  zoneIds: string[]
  experienceYears: number
  bio?: string
}): Promise<ProfessionalProfile> {
  const { data } = await api.PATCH('/api/v1/professionals/me', { body: input })
  return data ?? emptyResponse()
}

export async function listDocuments(): Promise<DocumentDto[]> {
  const { data } = await api.GET('/api/v1/pro/documents', {})
  return Array.isArray(data) ? data : []
}

export async function getDocumentUploadUrl(input: {
  type: DocumentType
  fileName: string
  contentType: DocumentContentType
  sizeBytes: number
}): Promise<DocumentUploadUrl> {
  const { data } = await api.POST('/api/v1/pro/documents/upload-url', { body: input })
  return data ?? emptyResponse()
}

function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  const base = API_BASE_URL.replace(/\/$/, '')
  return `${base}${url.startsWith('/') ? url : `/${url}`}`
}

export async function uploadDocumentFile(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void,
  method = 'PUT',
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, resolveApiUrl(uploadUrl))

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return
      onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)))
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
        return
      }
      reject(new ApiError('Le téléversement a échoué. Réessayez.', 'UPLOAD_FAILED', xhr.status))
    }

    xhr.onerror = () => {
      reject(new ApiError('Le téléversement a échoué. Réessayez.', 'UPLOAD_FAILED', 0))
    }

    xhr.onabort = () => {
      reject(new ApiError('Le téléversement a été interrompu.', 'UPLOAD_ABORTED', 0))
    }

    xhr.setRequestHeader('Content-Type', contentType)
    xhr.send(file)
  })
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('fr-FR')
}

export function documentTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    ID_CARD: 'Carte d’identité',
    PROFILE_PHOTO: 'Photo de profil',
    DIPLOMA: 'Diplôme',
    PROFESSIONAL_CERTIFICATE: 'Certificat professionnel',
    REFERENCE_LETTER: 'Lettre de référence',
    WORK_PHOTO: 'Photo de chantier',
    BREAKDOWN_PHOTO: 'Photo de panne',
  }
  return labels[type] ?? type
}

export function documentStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    PENDING: 'En attente',
    SUBMITTED: 'Soumis',
    APPROVED: 'Approuvé',
    REJECTED: 'Refusé',
    EXPIRED: 'Expiré',
    ARCHIVED: 'Archivé',
  }
  return labels[status] ?? status
}

export function certificationBadgeLabel(certification: CertificationSummary): string {
  return certification.label ?? certification.status
}

export function expiringDocumentStatus(
  document: ExpiringDocument,
  documents: DocumentDto[] = [],
): string {
  const match = documents.find((item) => item.id === document.id)
  if (match) return documentStatusLabel(match.status)
  if (document.expiresAt && new Date(document.expiresAt).getTime() < Date.now()) {
    return documentStatusLabel('EXPIRED')
  }
  return documentStatusLabel('PENDING')
}

function emptyResponse(): never {
  throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
}
