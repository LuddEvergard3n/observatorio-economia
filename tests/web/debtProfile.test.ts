import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validateDebtProfile } from '../../src/lib/debtProfile'
import { validateGrossFinancing, type GrossFinancing } from '../../src/lib/debtFinancing'

const snapshot: unknown = JSON.parse(readFileSync('public/data/debt-profile-2026-10.json', 'utf8'))
const financing = JSON.parse(readFileSync('public/data/debt-gross-financing-imf-2026.json', 'utf8')) as GrossFinancing

describe('pinned Treasury debt report', () => {
  it('reconciles source totals without treating maturities as separate stocks', () => {
    const profile = validateDebtProfile(snapshot)
    expect(profile.totalBillion).toBeCloseTo(9500.57, 1)
    expect(profile.maturities.upTo12Billion).toBeLessThan(profile.maturities.upTo24Billion)
    expect(profile.maturities.upTo24Billion).toBeLessThan(profile.maturities.upTo36Billion)
    expect(profile.holders.reduce((sum, item) => sum + item.billion, 0)).toBeCloseTo(profile.internalBillion, 2)
    expect(profile.sourceSha256).toMatch(/^[a-f0-9]{64}$/)
  })

  it('rejects an incomplete or altered composition', () => {
    const profile = validateDebtProfile(snapshot)
    expect(() => validateDebtProfile({ ...profile, indexers:profile.indexers.slice(1) })).toThrow()
    expect(() => validateDebtProfile({ ...profile, maturities:{ ...profile.maturities, upTo36Billion:profile.totalBillion + 1 } })).toThrow()
  })

  it('labels the IMF gross-financing estimate separately from Treasury maturities', () => {
    const data = validateGrossFinancing(financing)
    expect(data.coverage).toBe('general government')
    expect(data.points[0]).toEqual({ year:2025, percent:26.1, status:'actual' })
    expect(data.points[1].status).toBe('projection')
    expect(() => validateGrossFinancing({ ...data, points:data.points.slice(1) })).toThrow()
  })
})
