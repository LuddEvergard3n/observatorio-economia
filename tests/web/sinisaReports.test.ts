import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { Indicator, Dataset } from '../../src/lib/types'

it('publishes the report years and keeps distinct SINISA denominators', () => {
  const catalog = JSON.parse(readFileSync('catalog/catalog.json', 'utf8')) as { indicators: Indicator[] }
  const values: Record<string, number[]> = {
    'water-network-sinisa': [84.1, 84.5],
    'water-distribution-losses': [39.5, 40.0],
    'sewage-network': [59.7, 62.3, 61.4],
    'sewage-treated-collected': [85.2, 83.7],
    'waste-collection-sinisa': [92.6, 93.6],
    'waste-inadequate-disposal': [23.2, 17.3],
    'storm-underground-network': [32.7, 31.2],
    'storm-hydrological-impact': [0.55, 0.32],
  }
  for (const [id, expected] of Object.entries(values)) {
    const definition = catalog.indicators.find(indicator => indicator.id === id)
    expect(definition?.provider).toBe('local')
    const data = JSON.parse(readFileSync(`public/data/series/${id}.json`, 'utf8')) as Dataset
    expect(data.series).toHaveLength(1)
    expect(data.series[0].country).toBe('BRA')
    expect(data.series[0].observations.map(point => point.value)).toEqual(expected)
    expect(data.series[0].observations.map(point => point.period)).toEqual(id === 'sewage-network' ? ['2023', '2024', '2025'] : ['2024', '2025'])
    expect(data.provenance.length).toBeGreaterThanOrEqual(2)
  }
  expect(catalog.indicators.find(indicator => indicator.id === 'waste-controlled')?.provider).toBe('pending')
  expect(catalog.indicators.find(indicator => indicator.id === 'sewage-network-treatment')?.code).toContain('sinisa-esgoto-2023.json')
})
