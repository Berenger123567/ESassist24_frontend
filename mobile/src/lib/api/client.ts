/**
 * Client typé du contrat ESAssist — application mobile.
 *
 * Types générés depuis `backend/docs/openapi.json` par `npm run api:generate`.
 * Aucune règle métier ici : transport, en-tête de plateforme, format d'erreur
 * normatif et clé d'idempotence.
 */

import createClient, { type Middleware } from 'openapi-fetch'
import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'
import {
  clearStoredAuth,
  getAccessToken,
  getDeviceId,
  getStoredCsrfToken,
  getStoredRefreshToken,
  setAccessToken,
  setStoredCsrfToken,
  setStoredRefreshToken,
} from '../../features/session/token-store'
import type { paths } from './schema'

/**
 * Valeur exigée par le backend pour `X-Client-Platform` : `web`, `android` ou
 * `ios` (voir `parseClientPlatform`). `mobile` est refusé en 400.
 */
export function clientPlatform(): 'web' | 'android' | 'ios' {
  if (Platform.OS === 'ios') return 'ios'
  if (Platform.OS === 'android') return 'android'
  return 'web'
}

/**
 * Origine de l'API, sans `/api/v1` (les chemins générés contiennent le préfixe).
 *
 * En développement, renseigner `EXPO_PUBLIC_API_URL` dans `.env`.
 * Sur un émulateur Android, `localhost` désigne l'émulateur : utiliser
 * `http://10.0.2.2:4010` pour joindre le mock Prism de la machine hôte.
 */
export const API_BASE_URL: string = process.env.EXPO_PUBLIC_API_URL ?? ''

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

function isErrorBody(value: unknown): value is { error: ApiErrorPayload } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof (value as { error: unknown }).error === 'object'
  )
}

let refreshInFlight: Promise<boolean> | null = null

async function refreshMobileSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const [refreshToken, csrfToken, deviceId] = await Promise.all([
        getStoredRefreshToken(),
        getStoredCsrfToken(),
        getDeviceId(),
      ])
      if (!refreshToken) {
        await clearStoredAuth()
        return false
      }
      if (clientPlatform() === 'web' && !csrfToken) {
        await clearStoredAuth()
        return false
      }
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Client-Platform': clientPlatform(),
        'X-Device-Id': deviceId,
      }
      if (csrfToken) headers['X-CSRF-Token'] = csrfToken

      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ refreshToken, deviceId }),
      })
      if (!res.ok) {
        await clearStoredAuth()
        return false
      }
      const json = (await res.json()) as {
        accessToken?: string
        refreshToken?: string
        csrfToken?: string
      }
      if (!json.accessToken) {
        await clearStoredAuth()
        return false
      }
      setAccessToken(json.accessToken)
      if (json.refreshToken) await setStoredRefreshToken(json.refreshToken)
      if (json.csrfToken) await setStoredCsrfToken(json.csrfToken)
      return true
    } catch {
      await clearStoredAuth()
      return false
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

const platformMiddleware: Middleware = {
  async onRequest({ request }) {
    request.headers.set('X-Client-Platform', clientPlatform())
    request.headers.set('X-Device-Id', await getDeviceId())

    const token = getAccessToken()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)

    return request
  },

  async onResponse({ request, response }) {
    if (response.ok) return response

    if (
      response.status === 401 &&
      !request.url.includes('/auth/refresh') &&
      !request.url.includes('/auth/otp/') &&
      !request.headers.get('X-Retried-After-Refresh')
    ) {
      const refreshed = await refreshMobileSession()
      if (refreshed) {
        const retryHeaders = new Headers(request.headers)
        retryHeaders.set('X-Retried-After-Refresh', '1')
        const nextToken = getAccessToken()
        if (nextToken) retryHeaders.set('Authorization', `Bearer ${nextToken}`)
        const retried = await fetch(new Request(request, { headers: retryHeaders }))
        if (retried.ok) return retried
        const retryPayload = (await retried.clone().json().catch(() => null)) as unknown
        if (isErrorBody(retryPayload)) {
          throw new ApiError(
            retryPayload.error.message ?? 'La demande a été refusée.',
            retryPayload.error.code ?? 'UNKNOWN_ERROR',
            retried.status,
            retryPayload.error.details,
          )
        }
        throw new ApiError('La demande a été refusée.', 'UNKNOWN_ERROR', retried.status)
      }
    }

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
    if (error instanceof Error && error.name === 'AbortError') return error
    return new ApiError(
      'Le serveur est injoignable. Vérifiez votre connexion puis réessayez.',
      'NETWORK_ERROR',
      0,
    )
  },
}

export const api = createClient<paths>({ baseUrl: API_BASE_URL })
api.use(platformMiddleware)

export function createIdempotencyKey(): string {
  return Crypto.randomUUID()
}

export function idempotencyHeaders(key = createIdempotencyKey()): { 'idempotency-key': string } {
  return { 'idempotency-key': key }
}
