import { describe, expect, it } from 'vitest'
import {
  formatCents,
  isNonEmpty,
  isPhoneValid,
  isUuid,
  normalizePhone,
  parsePositiveInteger,
} from './index'

describe('validation partagée', () => {
  it('normalise et valide un numéro béninois', () => {
    expect(normalizePhone('+229 97 00 00 00')).toBe('+22997000000')
    expect(isPhoneValid('+229 97 00 00 00')).toBe(true)
    expect(isPhoneValid('+33612345678')).toBe(false)
  })

  it('valide un UUID et rejette les identifiants invalides', () => {
    expect(isUuid('3f2f1c2a-5f4e-4b3a-8f2e-2d1c0b9a7e64')).toBe(true)
    expect(isUuid('pas-un-uuid')).toBe(false)
  })

  it('formate les montants en francs CFA sans décimales', () => {
    expect(formatCents(15000)).toMatch(/150/)
    expect(formatCents(0)).toMatch(/0/)
  })

  it('filtre les entiers positifs et les chaînes vides', () => {
    expect(parsePositiveInteger('12')).toBe(12)
    expect(parsePositiveInteger('0')).toBeNull()
    expect(parsePositiveInteger(-3)).toBeNull()
    expect(isNonEmpty('  ')).toBe(false)
    expect(isNonEmpty(' ok ')).toBe(true)
  })
})
