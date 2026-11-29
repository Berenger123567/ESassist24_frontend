export function normalizePhone(value: string): string {
  const compact = value.trim().replace(/[\s().-]/g, '').replace(/^00/, '+')
  if (compact.startsWith('+')) return compact
  if (/^0\d{9}$/.test(compact) || /^\d{8}$/.test(compact)) return `+229${compact}`
  return compact
}

export function isPhoneValid(value: string): boolean {
  return /^\+229(?:\d{8}|0\d{9})$/.test(normalizePhone(value))
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

export function parsePositiveInteger(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed <= 0) return null
  return parsed
}

export function isNonEmpty(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0
}
