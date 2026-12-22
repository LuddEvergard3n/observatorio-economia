import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { calculateHistoricalTrajectories, earlyDataset, type EarlyTrajectories, type HistoricalPackage } from '../../src/lib/historicalTrajectories'

const snapshot = JSON.parse(readFileSync('public/data/trajectories-gdp-ppp.json', 'utf8')) as HistoricalPackage
const early = JSON.parse(readFileSync('public/data/trajectories-before-1990.json', 'utf8')) as EarlyTrajectories

describe('historical country comparisons', () => {
  it('uses one common year and preserves the published starting income gap', () => {
    const result = calculateHistoricalTrajectories(snapshot)
    expect(result.startYear).toBe(1990)
    expect(result.contextYear).toBe(1995)
    expect(result.rows).toHaveLength(6)
    expect(result.rows.find(row => row.country === 'FIN')!.startingRatioToBrazil).toBeGreaterThan(3)
    expect(result.rows.find(row => row.country === 'POL')!.startingRatioToBrazil).toBeGreaterThan(1)
  })

  it('rejects an incomplete source package', () => {
    expect(() => calculateHistoricalTrajectories({ ...snapshot, datasets: snapshot.datasets.slice(1) })).toThrow()
  })

  it('keeps missing annual values as gaps in the growth index', () => {
    const datasets = structuredClone(snapshot.datasets)
    const finland = datasets.find(data => data.id === 'gdp-ppp')!.series.find(series => series.country === 'FIN')!
    finland.observations.find(point => point.period === '2000')!.value = null
    const result = calculateHistoricalTrajectories({ ...snapshot, datasets })
    expect(result.indexed.series.find(series => series.country === 'FIN')!.observations.find(point => point.period === '2000')!.value).toBeNull()
  })

  it('keeps pre-1990 estimates separate and does not invent Estonia in 1950', () => {
    const data = earlyDataset(early)
    expect(data.series.find(series => series.country === 'EST')!.observations.some(point => point.period === '1950')).toBe(false)
    expect(data.series.find(series => series.country === 'FIN')!.observations.find(point => point.period === '1950')!.value!)
      .toBeGreaterThan(data.series.find(series => series.country === 'BRA')!.observations.find(point => point.period === '1950')!.value!)
    expect(() => earlyDataset({ ...early, sourceSha256: '' })).toThrow()
  })
})
