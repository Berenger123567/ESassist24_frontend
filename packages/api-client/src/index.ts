import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from './schema'

export type { components, operations, paths } from './schema'

export interface ApiErrorPayload {
  code?: string
  message?: string
  details?: Record<string, unknown>
}

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly details?: Record<string, unknown>

  constructor(message: string, code: string, status: number, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

export interface ApiClientHooks {
  baseUrl: string
  platform: 'web' | 'admin'
  getAccessToken: () => string | null
  getDeviceId: () => string
  refreshAccess?: () => Promise<boolean>
  onAuthFailure?: () => void
}

function isErrorBody(value: unknown): value is { error: ApiErrorPayload } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as { error: unknown }).error === 'object'
  )
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function idempotencyHeaders(key = createIdempotencyKey()): { 'idempotency-key': string } {
  return { 'idempotency-key': key }
}

export function createApiClient(hooks: ApiClientHooks) {
  const snapshots = new Map<string, Request>()
  let refreshing: Promise<boolean> | null = null

  async function refreshOnce(): Promise<boolean> {
    if (!hooks.refreshAccess) return false
    if (!refreshing) {
      refreshing = hooks.refreshAccess().finally(() => {
        refreshing = null
      })
    }
    return refreshing
  }

  const middleware: Middleware = {
    onRequest({ request, id }) {
      snapshots.set(id, request.clone())
      request.headers.set('X-Client-Platform', hooks.platform)
      const token = hooks.getAccessToken()
      if (token) request.headers.set('Authorization', `Bearer ${token}`)
      request.headers.set('X-Device-Id', hooks.getDeviceId())
      return request
    },

    async onResponse({ request, response, id }) {
      const snapshot = snapshots.get(id)
      snapshots.delete(id)

      const isRefreshRequest = request.url.includes('/api/v1/auth/refresh')
      if (
        response.status === 401 &&
        !isRefreshRequest &&
        !request.headers.has('X-Auth-Retry')
      ) {
        const refreshed = await refreshOnce()
        if (refreshed && snapshot) {
          const retry = snapshot.clone()
          retry.headers.set('X-Auth-Retry', '1')
          const token = hooks.getAccessToken()
          if (token) retry.headers.set('Authorization', `Bearer ${token}`)
          return fetch(retry)
        }
        hooks.onAuthFailure?.()
      }

      if (response.ok) return response

      const payload = (await response.clone().json().catch(() => null)) as unknown

      if (isErrorBody(payload)) {
        throw new ApiError(
          payload.error.message ?? 'La demande a été refusée.',
          payload.error.code ?? 'UNKNOWN_ERROR',
          response.status,
          payload.error.details,
        )
      }

      throw new ApiError('La demande a été refusée.', 'UNKNOWN_ERROR', response.status)
    },

    onError({ error }) {
      if (error instanceof ApiError) return error
      if (error instanceof DOMException && error.name === 'AbortError') return error
      return new ApiError(
        'Le serveur est injoignable. Vérifiez votre connexion puis réessayez.',
        'NETWORK_ERROR',
        0,
      )
    },
  }

  const api = createClient<paths>({ baseUrl: hooks.baseUrl, credentials: 'include' })
  api.use(middleware)
  return api
}
