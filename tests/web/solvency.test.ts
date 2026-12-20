import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { solvencyMonthlyIds, solvencyMonthlyValues } from '../../src/lib/solvency'
import type { Dataset } from '../../src/lib/types'

const datasets = new Map<string, Dataset>(solvencyMonthlyIds.map(id => [id, JSON.parse(readFileSync(`public/data/series/${id}.json`, 'utf8')) as Dataset]))

describe('same-month spending and debt comparison', () => {
  it('uses the latest month shared by all five series and compares the same month a year earlier', () => {
    const result = solvencyMonthlyValues(datasets)
    expect(result.periods[0] >= '2026-08').toBe(true)
    expect(result.rows('2026-08')).toHaveLength(5)
    const debt = result.rows('2026-08').find(row => row.id === 'household-debt')!
    const publishedYearEarlier = datasets.get('household-debt')!.series.find(series => series.country === 'BRA')!.observations.find(point => point.period === '2025-08')!.value
    expect(debt.previous).toBe(publishedYearEarlier)
    expect(debt.change).toBeCloseTo(debt.current - debt.previous!, 8)
  })

  it('does not fill a missing earlier observation', () => {
    const modified = new Map(datasets)
    const debt = structuredClone(modified.get('household-debt')!)
    debt.series.find(series => series.country === 'BRA')!.observations.find(point => point.period === '2025-08')!.value = null
    modified.set('household-debt', debt)
    expect(solvencyMonthlyValues(modified).rows('2026-08').find(row => row.id === 'household-debt')!.change).toBeNull()
  })
})
