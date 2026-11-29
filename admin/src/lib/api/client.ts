import {
  ApiError,
  createApiClient,
  createIdempotencyKey,
  idempotencyHeaders,
  type ApiErrorPayload,
} from '@ea/api-client'
import {
  clearStoredAuth,
  getAccessToken,
  getCsrfToken,
  getDeviceId,
} from '../../features/session/token-store'

export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? ''
export { ApiError, createIdempotencyKey, idempotencyHeaders }
export type { ApiErrorPayload }

async function refreshAccess(): Promise<boolean> {
  if (!getCsrfToken()) {
    clearStoredAuth()
    return false
  }
  try {
    const { refreshSession } = await import('../../features/session/session-api')
    await refreshSession()
    return true
  } catch {
    clearStoredAuth()
    return false
  }
}

function onAuthFailure(): void {
  clearStoredAuth()
  window.dispatchEvent(new Event('ea:auth-failed'))
}

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  platform: 'admin',
  getAccessToken,
  getDeviceId,
  refreshAccess,
  onAuthFailure,
})
