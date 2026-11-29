import { ApiError } from '@ea/api-client'
import { api } from '../../lib/api/client'
import type { components } from '../../lib/api/schema'

type S = components['schemas']

export type LegalDocument = S['LegalDocumentResponseDto']
export type LegalDocumentPage = { data: LegalDocument[]; nextCursor?: string | null }
export type PublishLegalDocumentInput = S['PublishLegalDocumentDto']
export type AdminDataRequest = S['AdminDataRequestResponseDto']
export type UpdateAdminDataRequestStatusInput = S['UpdateDataRequestStatusDto']
export type DataRequest = S['DataRequestResponseDto']
export type Backup = S['BackupResponseDto']
export type BackupPage = S['BackupPageDto']
export type VerifyBackupInput = S['VerifyBackupDto']
export type SecurityPosture = S['SecurityPostureDto']

type Page<T> = { data: T[]; nextCursor?: string | null }

type LegalDocumentsGet = (
  path: '/api/v1/legal/documents',
  options: { params: { query: { cursor?: string; limit?: number; type?: string } } },
) => Promise<{ data?: LegalDocumentPage }>

type VerifyBackupPost = (
  path: '/api/v1/admin/backups/{id}/verify',
  options: {
    params: { path: { id: string } }
    body?: VerifyBackupInput
  },
) => Promise<{ data?: Backup }>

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

export async function listLegalDocuments(
  params: { cursor?: string; limit?: number; type?: string } = {},
): Promise<LegalDocumentPage> {
  const getLegalDocuments = api.GET as unknown as LegalDocumentsGet
  const { data } = await getLegalDocuments('/api/v1/legal/documents', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
        type: params.type,
      },
    },
  })
  return pageOrThrow(data)
}

export async function publishLegalDocument(input: PublishLegalDocumentInput): Promise<LegalDocument> {
  const { data } = await api.POST('/api/v1/legal/documents', { body: input })
  return dataOrThrow(data)
}

export async function listAdminDataRequests(
  params: { cursor?: string; limit?: number; status?: string } = {},
): Promise<AdminDataRequest[]> {
  void params
  const { data } = await api.GET('/api/v1/admin/data-requests', {})
  return dataOrThrow(data)
}

export async function updateAdminDataRequestStatus(
  id: string,
  input: UpdateAdminDataRequestStatusInput,
): Promise<DataRequest> {
  const { data } = await api.PATCH('/api/v1/admin/data-requests/{id}', {
    params: { path: { id } },
    body: input,
  })
  return dataOrThrow(data)
}

export async function listBackups(
  params: { cursor?: string; limit?: number } = {},
): Promise<BackupPage> {
  const { data } = await api.GET('/api/v1/admin/backups', {
    params: {
      query: {
        cursor: params.cursor,
        limit: params.limit,
      },
    },
  })
  return pageOrThrow(data)
}

export async function verifyBackup(
  id: string,
  input?: VerifyBackupInput,
): Promise<Backup> {
  const verify = api.POST as unknown as VerifyBackupPost
  const { data } = await verify('/api/v1/admin/backups/{id}/verify', {
    params: { path: { id } },
    ...(input === undefined ? {} : { body: input }),
  })
  return dataOrThrow(data)
}

export async function getSecurityPosture(): Promise<SecurityPosture> {
  const { data } = await api.GET('/api/v1/admin/security-posture', {})
  return dataOrThrow(data)
}
