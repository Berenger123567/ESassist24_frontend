import { ApiError, api, createIdempotencyKey, idempotencyHeaders } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

type S = components['schemas']

export type AdminIndicators = S['TrustIndicatorsDto']
export type AdminSecurityPosture = S['SecurityPostureDto']
export type VerificationStatus = S['VerificationSummaryDto']['status']
export type VerificationSummary = S['VerificationSummaryDto']
export type VerificationDetail = S['VerificationDetailDto']
export type VerificationDocument = S['VerificationDocumentDto']
export type VerificationDecision = S['VerificationDecisionDto']
export type VerificationDecisionResponse = S['VerificationDecisionResponseDto']
export type VerificationPage = S['VerificationPageDto']
export type DocumentViewLink = S['DocumentViewUrlResponseDto']
export type AuditLog = S['AuditLogResponseDto']
export type AuditLogPage = S['AuditLogPageDto']
export type AdminInvitation = S['AdminInvitationResponseDto']
export type CreatedAdminInvitation = S['CreatedAdminInvitationResponseDto']
export type InvitationRole = S['CreateAdminInvitationDto']['role']
export type Evaluator = S['EvaluatorResponseDto']
export type EvaluatorPage = S['EvaluatorPageDto']
export type ProfessionalSearchResult = S['PublicProfessionalProfileDto']
export type ProfessionalSearchPage = S['ProfessionalSearchResponseDto']
export type Suspension = S['SuspensionResponseDto']
export type SuspensionPage = S['SuspensionPageDto']
export type EvaluationGrid = S['EvaluationGridResponseDto']
export type EvaluationGridPage = S['EvaluationGridPageDto']
export type EvaluationGridDraft = S['CreateEvaluationGridDto']
export type EvaluationGridUpdate = S['UpdateEvaluationGridDto']
export type EvaluationCriterion = S['EvaluationCriterionResponseDto']
export type EvaluationCriterionDraft = S['CreateEvaluationCriterionDto']
export type EvaluationCriteriaReplace = S['ReplaceEvaluationCriteriaDto']
export type EvaluationAssignment = S['EvaluationAssignmentResponseDto']
export type EvaluationAssignmentPage = S['EvaluationAssignmentPageDto']
export type EvaluationAssignmentDraft = S['CreateEvaluationAssignmentDto']
export type EvaluationAssignmentStatus = S['EvaluationAssignmentResponseDto']['status']
export type EvaluationResultDraft = S['EvaluationResultInputDto']
export type EvaluationResultsSave = S['SaveEvaluationResultsDto']
export type EvaluationSubmission = S['EvaluationSubmissionResponseDto']
export type EvaluatorEvaluationSubmission = S['EvaluatorEvaluationSubmissionDto']
export type ProfessionalCertification = S['CertificationResponseDto']

export interface VerificationListParams {
  status?: VerificationStatus | VerificationStatus[] | 'ALL'
  sort?: 'oldest' | 'newest'
  overdue?: boolean
  cursor?: string
  limit?: number
}

export interface AuditLogListParams {
  action?: string
  actorId?: string
  targetType?: string
  targetId?: string
  from?: string
  to?: string
  cursor?: string
  limit?: number
}

export interface EvaluatorListParams {
  search?: string
  limit?: number
}

export interface ProfessionalSearchParams {
  lat: number
  lng: number
  radiusKm: number
  specialtyCode?: 'BUILDING_REPAIR' | 'INDUSTRIAL' | 'SOLAR_PV' | 'GENERATORS' | 'PANELS_THREE_PHASE'
  availableOnly?: boolean
  limit?: number
}

export interface SuspensionListParams {
  cursor?: string
  limit?: number
  status?: S['SuspensionResponseDto']['status']
  professionalProfileId?: string
}

export interface EvaluationAssignmentListParams {
  status?: EvaluationAssignmentStatus
  evaluatorId?: string
  profileId?: string
  cursor?: string
  limit?: number
}

export interface ExpiringVerificationDocument {
  verificationId: string
  profileId: string
  phone: string
  document: VerificationDocument
  expiresAt: string
  daysUntilExpiry: number
  state: 'EXPIRED' | 'SOON' | 'FUTURE'
  complementRequestedAt?: string | null
  complementDueAt?: string | null
}

function dataOrThrow<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new ApiError('Le serveur a renvoyé une réponse vide.', 'EMPTY_RESPONSE', 0)
  }
  return value
}

function verificationStatusQuery(status: VerificationListParams['status']): string | undefined {
  if (!status || status === 'ALL') return undefined
  return Array.isArray(status) ? status.join(',') : status
}

export async function getAdminIndicators(): Promise<AdminIndicators> {
  const { data } = await api.GET('/api/v1/admin/indicators', {})
  return dataOrThrow(data)
}

export async function getAdminSecurityPosture(): Promise<AdminSecurityPosture> {
  const { data } = await api.GET('/api/v1/admin/security-posture', {})
  return dataOrThrow(data)
}

export async function listAdminVerifications(params: VerificationListParams = {}): Promise<VerificationPage> {
  const { data } = await api.GET('/api/v1/admin/verifications', {
    params: {
      query: {
        status: verificationStatusQuery(params.status),
        sort: params.sort,
        cursor: params.cursor,
        limit: params.limit,
        overdue: params.overdue,
      },
    },
  })
  return dataOrThrow(data)
}

export async function getAdminVerification(id: string): Promise<VerificationDetail> {
  const { data } = await api.GET('/api/v1/admin/verifications/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function decideAdminVerification(
  id: string,
  body: VerificationDecision,
  idempotencyKey: string = createIdempotencyKey(),
): Promise<VerificationDecisionResponse> {
  const { data } = await api.POST('/api/v1/admin/verifications/{id}/decision', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
    body,
  })
  return dataOrThrow(data)
}

export async function getAdminDocumentViewLink(id: string): Promise<DocumentViewLink> {
  const { data } = await api.GET('/api/v1/admin/documents/{id}/view-url', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function listAdminAuditLogs(params: AuditLogListParams = {}): Promise<AuditLogPage> {
  const { data } = await api.GET('/api/v1/admin/audit-logs', {
    params: {
      query: {
        action: params.action,
        actorId: params.actorId,
        targetType: params.targetType,
        targetId: params.targetId,
        from: params.from,
        to: params.to,
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return dataOrThrow(data)
}

export async function listAdminInvitations(): Promise<AdminInvitation[]> {
  const { data } = await api.GET('/api/v1/admin/invitations', {})
  return dataOrThrow(data)
}

export async function createAdminInvitation(input: {
  phone: string
  role: InvitationRole
  email?: string
}): Promise<CreatedAdminInvitation> {
  const { data } = await api.POST('/api/v1/admin/invitations', { body: input })
  return dataOrThrow(data)
}

export async function listAdminEvaluators(params: EvaluatorListParams = {}): Promise<EvaluatorPage> {
  const { data } = await api.GET('/api/v1/admin/evaluators', {
    params: {
      query: {
        search: params.search,
        limit: params.limit,
      },
    },
  })
  return dataOrThrow(data)
}

export async function createEvaluator(input: {
  phone: string
  email?: string
}): Promise<CreatedAdminInvitation> {
  const { data } = await api.POST('/api/v1/admin/evaluators', { body: input })
  return dataOrThrow(data)
}

export async function searchProfessionals(params: ProfessionalSearchParams): Promise<ProfessionalSearchPage> {
  const { data } = await api.GET('/api/v1/professionals/search', {
    params: {
      query: {
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radiusKm,
        specialtyCode: params.specialtyCode,
        availableOnly: params.availableOnly,
        limit: params.limit,
      },
    },
  })
  return dataOrThrow(data)
}

export async function suspendProfessional(
  id: string,
  body: S['SuspendProfessionalDto'],
  idempotencyKey: string = createIdempotencyKey(),
): Promise<Suspension> {
  const { data } = await api.POST('/api/v1/admin/professionals/{id}/suspend', {
    params: {
      path: { id },
      header: idempotencyHeaders(idempotencyKey),
    },
    body,
  })
  return dataOrThrow(data)
}

export async function listAdminSuspensions(params: SuspensionListParams = {}): Promise<SuspensionPage> {
  const { data } = await api.GET('/api/v1/admin/suspensions', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        status: params.status,
        professionalProfileId: params.professionalProfileId,
      },
    },
  })
  return dataOrThrow(data)
}

export async function listEvaluationGrids(): Promise<EvaluationGridPage> {
  const { data } = await api.GET('/api/v1/admin/evaluation-grids', {})
  return dataOrThrow(data)
}

export async function getEvaluationGrid(id: string): Promise<EvaluationGrid> {
  const { data } = await api.GET('/api/v1/admin/evaluation-grids/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function createEvaluationGrid(input: EvaluationGridDraft): Promise<EvaluationGrid> {
  const { data } = await api.POST('/api/v1/admin/evaluation-grids', { body: input })
  return dataOrThrow(data)
}

export async function updateEvaluationGrid(id: string, input: EvaluationGridUpdate): Promise<EvaluationGrid> {
  const { data } = await api.PATCH('/api/v1/admin/evaluation-grids/{id}', {
    params: { path: { id } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function deactivateEvaluationGrid(id: string): Promise<EvaluationGrid> {
  const { data } = await api.DELETE('/api/v1/admin/evaluation-grids/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function replaceEvaluationCriteria(
  id: string,
  criteria: EvaluationCriterionDraft[],
): Promise<EvaluationGrid> {
  const body: EvaluationCriteriaReplace = { criteria }
  const { data } = await api.PUT('/api/v1/admin/evaluation-grids/{id}/criteria', {
    params: { path: { id } },
    body,
  })
  return dataOrThrow(data)
}

export async function listAdminEvaluationAssignments(
  params: EvaluationAssignmentListParams = {},
): Promise<EvaluationAssignmentPage> {
  const { data } = await api.GET('/api/v1/admin/evaluations/assignments', {
    params: {
      query: {
        status: params.status,
        evaluatorId: params.evaluatorId,
        profileId: params.profileId,
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return dataOrThrow(data)
}

export async function getAdminEvaluationAssignment(id: string): Promise<EvaluationAssignment> {
  const { data } = await api.GET('/api/v1/admin/evaluations/assignments/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function createAdminEvaluationAssignment(input: EvaluationAssignmentDraft): Promise<EvaluationAssignment> {
  const { data } = await api.POST('/api/v1/admin/evaluations/assignments', { body: input })
  return dataOrThrow(data)
}

export async function listEvaluatorAssignments(
  params: EvaluationAssignmentListParams = {},
): Promise<EvaluationAssignmentPage> {
  const { data } = await api.GET('/api/v1/evaluator/assignments', {
    params: {
      query: {
        status: params.status,
        evaluatorId: params.evaluatorId,
        profileId: params.profileId,
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return dataOrThrow(data)
}

export async function getEvaluatorAssignment(id: string): Promise<EvaluationAssignment> {
  const { data } = await api.GET('/api/v1/evaluator/assignments/{id}', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function saveEvaluatorResults(id: string, results: EvaluationResultDraft[]): Promise<EvaluationAssignment> {
  const body: EvaluationResultsSave = { results }
  const { data } = await api.PUT('/api/v1/evaluator/assignments/{id}/results', {
    params: { path: { id } },
    body,
  })
  return dataOrThrow(data)
}

export async function submitEvaluatorAssignment(id: string): Promise<EvaluationSubmission> {
  const { data } = await api.POST('/api/v1/evaluator/assignments/{id}/submit', {
    params: { path: { id } },
  })
  return dataOrThrow(data)
}

export async function submitEvaluatorEvaluation(input: EvaluatorEvaluationSubmission): Promise<EvaluationSubmission> {
  const { data } = await api.POST('/api/v1/evaluator/evaluations', { body: input })
  return dataOrThrow(data)
}

export async function getProfessionalEvaluationResults(): Promise<ProfessionalCertification> {
  const { data } = await api.GET('/api/v1/pro/evaluations', {})
  return dataOrThrow(data)
}

export async function getProfessionalCertification(): Promise<ProfessionalCertification> {
  const { data } = await api.GET('/api/v1/pro/certification', {})
  return dataOrThrow(data)
}

export async function listEvaluatorEvaluationResults(
  params: EvaluationAssignmentListParams = {},
): Promise<EvaluationAssignmentPage> {
  return listAdminEvaluationAssignments({ ...params, status: 'SUBMITTED' })
}

export async function listExpiringVerificationDocuments(options: {
  withinDays?: number
  maxPages?: number
  statuses?: VerificationStatus[]
} = {}): Promise<ExpiringVerificationDocument[]> {
  const withinDays = options.withinDays ?? 30
  const maxPages = options.maxPages ?? 5
  const summaries: VerificationSummary[] = []
  let cursor: string | undefined

  for (let page = 0; page < maxPages; page += 1) {
    const result = await listAdminVerifications({
      status: options.statuses,
      sort: 'oldest',
      cursor,
      limit: 50,
    })
    summaries.push(...result.data)
    if (!result.nextCursor) break
    cursor = result.nextCursor
  }

  const details = await Promise.all(
    summaries.map(async (summary) => {
      try {
        return await getAdminVerification(summary.id)
      } catch {
        return null
      }
    }),
  )

  const now = Date.now()
  const entries: ExpiringVerificationDocument[] = []

  for (const detail of details) {
    if (!detail) continue
    for (const document of detail.documents) {
      if (!document.expiresAt) continue
      const expiresAtTime = Date.parse(document.expiresAt)
      if (!Number.isFinite(expiresAtTime)) continue
      const daysUntilExpiry = Math.ceil((expiresAtTime - now) / 86_400_000)
      if (daysUntilExpiry > withinDays) continue
      entries.push({
        verificationId: detail.id,
        profileId: detail.profileId,
        phone: detail.phone,
        document,
        expiresAt: document.expiresAt,
        daysUntilExpiry,
        state: daysUntilExpiry < 0 ? 'EXPIRED' : daysUntilExpiry <= 7 ? 'SOON' : 'FUTURE',
        complementRequestedAt: detail.complementRequestedAt,
        complementDueAt: detail.complementDueAt,
      })
    }
  }

  return entries.sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt))
}
