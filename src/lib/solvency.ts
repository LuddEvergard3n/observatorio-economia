import type { Dataset } from './types'

export const solvencyMonthlyIds = ['retail-volume', 'household-debt', 'income-commitment', 'credit-default-households', 'credit-rate'] as const
export type SolvencyMonthlyId = typeof solvencyMonthlyIds[number]

/** Align only published Brazilian monthly values; no source is carried into another month. */
export function solvencyMonthlyValues(datasets: Map<string, Dataset>) {
  const values = new Map<SolvencyMonthlyId, Map<string, number>>()
  for (const id of solvencyMonthlyIds) {
    const dataset = datasets.get(id)
    if (!dataset || dataset.schemaVersion !== 1 || dataset.id !== id) throw new Error(`Série de solvência inválida: ${id}.`)
    const brazil = dataset.series.filter(series => series.country === 'BRA')
    if (brazil.length !== 1) throw new Error(`Cobertura brasileira inválida: ${id}.`)
    const months = new Map<string, number>()
    for (const point of brazil[0].observations) {
      if (point.value === null) continue
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(point.period) || !Number.isFinite(point.value) || months.has(point.period))
        throw new Error(`Observação mensal inválida: ${id} ${point.period}.`)
      months.set(point.period, point.value)
    }
    values.set(id, months)
  }
  const periods = [...values.get(solvencyMonthlyIds[0])!.keys()]
    .filter(month => solvencyMonthlyIds.every(id => values.get(id)!.has(month))).sort().reverse()
  return { periods, rows: (month: string) => {
    if (!periods.includes(month)) throw new Error('Mês fora da cobertura comum.')
    const previous = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`
    return solvencyMonthlyIds.map(id => {
      const current = values.get(id)!.get(month)!
      const past = values.get(id)!.get(previous)
      return { id, current, previous:past ?? null, change:past === undefined ? null : current - past }
    })
  } }
}
