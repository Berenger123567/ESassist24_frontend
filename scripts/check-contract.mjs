import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const contractPath = path.join(root, 'contracts', 'openapi', 'openapi.json')
const schemaPath = path.join(root, 'packages', 'api-client', 'src', 'schema.d.ts')

if (!existsSync(contractPath)) throw new Error('Contrat OpenAPI absent')
const contract = JSON.parse(readFileSync(contractPath, 'utf8'))
if (contract.info?.version !== '1.2.0') {
  throw new Error(`Version de contrat inattendue: ${contract.info?.version ?? 'inconnue'}`)
}

const required = [
  '/api/v1/auth/otp/request',
  '/api/v1/auth/otp/verify',
  '/api/v1/auth/refresh',
  '/api/v1/legal/consents',
  '/api/v1/me',
  '/api/v1/professionals/me',
  '/api/v1/pro/documents',
  '/api/v1/admin/verifications',
  '/api/v1/admin/evaluations/assignments',
  '/api/v1/evaluator/assignments',
  '/api/v1/requests',
  '/api/v1/pro/requests',
  '/api/v1/professionals/search',
  '/api/v1/conversations',
  '/api/v1/missions/{id}/start',
  '/api/v1/missions/{id}/events',
  '/api/v1/missions/{id}/positions',
  '/api/v1/missions/{id}/tracking',
  '/api/v1/missions/{id}/quotes',
  '/api/v1/missions/{id}/report',
  '/api/v1/missions/{id}/close',
  '/api/v1/payments/missions/{id}/intent',
  '/api/v1/payments/{id}/confirm',
  '/api/v1/ledger/me/entries',
  '/api/v1/subscriptions',
  '/api/v1/admin/payments',
  '/api/v1/admin/reconciliations',
  '/api/v1/admin/commission-rules',
  '/api/v1/missions/{id}/reviews',
  '/api/v1/claims',
  '/api/v1/warranties/{id}/requests',
  '/api/v1/admin/indicators',
  '/api/v1/admin/reviews/flagged',
  '/api/v1/admin/appeals/{id}/decision',
  '/api/v1/notifications',
  '/api/v1/legal/documents',
  '/api/v1/admin/backups',
  '/api/v1/admin/security-posture',
]

const missing = required.filter((route) => !contract.paths?.[route])
if (missing.length > 0) throw new Error(`Routes contrat manquantes: ${missing.join(', ')}`)
if (!existsSync(schemaPath)) throw new Error('Schéma généré absent: npm run api:generate')

process.stdout.write('Contrat OpenAPI frontend conforme (1.2.0)\n')
