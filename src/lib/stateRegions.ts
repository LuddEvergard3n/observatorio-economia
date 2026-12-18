import { stateFiscalSnapshot, stateFiscalYear } from '@/content/stateFiscal'
import type { Observation, StateMetric, StateRegionalDataset } from './types'

/** Return the most recent published value, skipping explicit gaps. */
export function latestStateValue(metric: StateMetric, uf: string): Observation | null {
  return metric.series.find(series => series.country === uf)?.observations.filter(point => point.value !== null).at(-1) ?? null
}

/** Add the audited fiscal snapshot to the collected regional package without duplicating its source table. */
export function regionalMetrics(data: StateRegionalDataset): StateMetric[] {
  const fiscal = (id: string, name: string, field: 'revenueMillions' | 'transferMillions'): StateMetric => ({
    id, name, unit: 'R$ milhões', frequency: 'annual', direction: 'neutral',
    source: field === 'revenueMillions' ? 'Receita Federal' : 'Tesouro Nacional',
    sourceUrl: field === 'revenueMillions' ? 'https://www.gov.br/receitafederal/dados/arrecadacao-estado.csv/view' : 'https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-da-uniao-total-por-estado',
    note: field === 'revenueMillions' ? 'Arrecadação federal administrada por UF; localização da arrecadação não equivale à incidência final do tributo.' : 'Transferências da União registradas para a UF; não incluem toda a despesa federal realizada no território.',
    series: stateFiscalSnapshot.map(row => ({ country: row.uf, observations: [{ period: String(stateFiscalYear), value: row[field], status: 'published' }] })),
  })
  return [...data.metrics, fiscal('federal-revenue', 'Arrecadação federal', 'revenueMillions'), fiscal('federal-transfers', 'Transferências da União', 'transferMillions')]
}

/** Rank states with missing values last and respect whether lower values are preferable. */
export function rankStates(data: StateRegionalDataset, metric: StateMetric) {
  const multiplier = metric.direction === 'lower' ? 1 : -1
  return data.states.map(state => ({ ...state, point: latestStateValue(metric, state.uf) }))
    .sort((a, b) => a.point?.value === null || !a.point ? 1 : b.point?.value === null || !b.point ? -1 : multiplier * (a.point.value - b.point.value))
}

/** Find closest observed values; these are statistical neighbours, not causal peers. */
export function closestStates(data: StateRegionalDataset, metric: StateMetric, uf: string, count = 3) {
  const selected = latestStateValue(metric, uf)?.value
  if (selected === null || selected === undefined) return []
  return data.states.filter(state => state.uf !== uf).map(state => ({ state, value: latestStateValue(metric, state.uf)?.value }))
    .filter((row): row is { state: typeof data.states[number]; value: number } => row.value !== null && row.value !== undefined)
    .sort((a, b) => Math.abs(a.value - selected) - Math.abs(b.value - selected)).slice(0, count).map(row => row.state.uf)
}
