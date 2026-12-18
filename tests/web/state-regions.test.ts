import { describe, expect, it } from 'vitest'
import { closestStates, latestStateValue, rankStates, regionalMetrics } from '../../src/lib/stateRegions'
import type { StateRegionalDataset } from '../../src/lib/types'

const data: StateRegionalDataset = {
  schemaVersion: 1, generatedAt: '2026-12-18T00:00:00Z',
  states: [
    { code: '11', uf: 'RO', name: 'Rondônia', region: 'Norte' },
    { code: '12', uf: 'AC', name: 'Acre', region: 'Norte' },
    { code: '13', uf: 'AM', name: 'Amazonas', region: 'Norte' },
  ],
  metrics: [{ id: 'test', name: 'Teste', unit: '%', frequency: 'annual', source: 'Fonte', sourceUrl: 'https://example.com', direction: 'lower', note: 'Nota', series: [
    { country: 'RO', observations: [{ period: '2023', value: 5, status: 'published' }, { period: '2024', value: null, status: 'missing' }] },
    { country: 'AC', observations: [{ period: '2024', value: 3, status: 'published' }] },
    { country: 'AM', observations: [{ period: '2024', value: 8, status: 'published' }] },
  ] }],
}

describe('state regional calculations', () => {
  it('skips explicit gaps when selecting the latest value', () => expect(latestStateValue(data.metrics[0], 'RO')?.value).toBe(5))
  it('respects lower-is-better ranking direction', () => expect(rankStates(data, data.metrics[0]).map(row => row.uf)).toEqual(['AC', 'RO', 'AM']))
  it('selects peers by value distance without including the selected state', () => expect(closestStates(data, data.metrics[0], 'RO', 2)).toEqual(['AC', 'AM']))
  it('adds both audited fiscal measures', () => expect(regionalMetrics(data).slice(-2).map(metric => metric.id)).toEqual(['federal-revenue', 'federal-transfers']))
})
