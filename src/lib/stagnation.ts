import type { Dataset } from './types'

export const stagnationDatasetIds = ['gdp-real', 'gdp-per-capita', 'gdp-ppp', 'population', 'gdp-ppp-world', 'ppp-conversion-brazil'] as const
export const comparableCountryIds = ['ARG', 'CHL', 'PRY', 'URY', 'MEX', 'COL', 'PER'] as const

export interface StagnationPoint { year: number; observed: number; world: number; peers: number }
export interface PeerScenario { country: string; growth: number; value: number; gapPercent: number }
export interface StagnationAnalysis {
  baseYear: number; endYear: number; pppFactor2021: number; points: StagnationPoint[]
  observed: { realGdp: number; realPerCapita: number; pppPerCapita: number }
  world: { value: number; gapPerCapita: number; gapReaisPerCapita: number; gapPercent: number; cumulativeIntl: number; cumulativeReais: number }
  peers: { value: number; gapPerCapita: number; gapReaisPerCapita: number; gapPercent: number; cumulativeIntl: number; cumulativeReais: number; members: PeerScenario[] }
  rank: { base: number; end: number; baseCount: number; endCount: number }
}

/** Return finite annual observations indexed by year. */
function annual(dataset: Dataset, country: string): Map<number, number> {
  return new Map((dataset.series.find(series => series.country === country)?.observations ?? [])
    .filter(point => /^\d{4}$/.test(point.period) && point.value !== null && Number.isFinite(point.value))
    .map(point => [Number(point.period), point.value!]))
}

/** Calculate the median without interpolating missing source observations. */
function median(values: number[]): number {
  if (!values.length) throw new Error('Não há países comparáveis com cobertura suficiente.')
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/** Rank Brazil among the tracked countries at one exact reference year. */
function rankAt(values: Map<string, Map<number, number>>, year: number): { rank: number; count: number } {
  const available = [...values.entries()].map(([country, points]) => ({ country, value: points.get(year) }))
    .filter((item): item is { country: string; value: number } => item.value !== undefined)
    .sort((a, b) => b.value - a.value)
  const index = available.findIndex(item => item.country === 'BRA')
  if (index < 0) throw new Error(`Brasil sem valor para o ranking de ${year}.`)
  return { rank: index + 1, count: available.length }
}

/** Build transparent mechanical counterfactuals from published annual trajectories. */
export function calculateStagnation(datasets: Map<string, Dataset>, trackedCountries: string[], baseYear = 2002): StagnationAnalysis {
  for (const id of stagnationDatasetIds) if (!datasets.has(id)) throw new Error(`Série necessária indisponível: ${id}.`)
  const ppp = datasets.get('gdp-ppp')!
  const brazil = annual(ppp, 'BRA')
  const world = annual(datasets.get('gdp-ppp-world')!, 'WLD')
  const realGdp = annual(datasets.get('gdp-real')!, 'BRA')
  const realPerCapita = annual(datasets.get('gdp-per-capita')!, 'BRA')
  const population = annual(datasets.get('population')!, 'BRA')
  const conversion = annual(datasets.get('ppp-conversion-brazil')!, 'BRA')
  const pppFactor2021 = conversion.get(2021)
  if (pppFactor2021 === undefined) throw new Error('Fator PPC brasileiro de 2021 indisponível.')
  const peerSeries = comparableCountryIds.map(country => ({ country, points: annual(ppp, country) }))
    .filter(item => item.points.has(baseYear))
  const brazilBase = brazil.get(baseYear)
  const worldBase = world.get(baseYear)
  if (brazilBase === undefined || worldBase === undefined) throw new Error(`Ano-base ${baseYear} sem cobertura completa.`)

  const endYear = [...brazil.keys()].filter(year => year >= baseYear && world.has(year) && realGdp.has(year) && realPerCapita.has(year) && population.has(year))
    .sort((a, b) => b - a)[0]
  if (!endYear) throw new Error('Não há ano final comum entre as séries necessárias.')
  const points: StagnationPoint[] = []
  let worldCumulativeIntl = 0
  let peerCumulativeIntl = 0
  for (let year = baseYear; year <= endYear; year++) {
    const observed = brazil.get(year)
    const worldValue = world.get(year)
    const people = population.get(year)
    if (observed === undefined || worldValue === undefined || people === undefined) continue
    const factors = peerSeries.map(item => {
      const value = item.points.get(year)
      return value === undefined ? null : value / item.points.get(baseYear)!
    }).filter((value): value is number => value !== null)
    if (!factors.length) continue
    const worldScenario = brazilBase * worldValue / worldBase
    const peerScenario = brazilBase * median(factors)
    points.push({ year, observed, world: worldScenario, peers: peerScenario })
    if (year > baseYear) {
      worldCumulativeIntl += (worldScenario - observed) * people
      peerCumulativeIntl += (peerScenario - observed) * people
    }
  }
  const last = points.find(point => point.year === endYear)
  if (!last) throw new Error(`Ano final ${endYear} sem contrafactual completo.`)
  const peers: PeerScenario[] = peerSeries.flatMap(item => {
    const end = item.points.get(endYear)
    if (end === undefined) return []
    const value = brazilBase * end / item.points.get(baseYear)!
    return [{ country:item.country, growth:(end / item.points.get(baseYear)! - 1) * 100, value, gapPercent:(value / last.observed - 1) * 100 }]
  }).sort((a, b) => b.growth - a.growth)
  const rankings = new Map(trackedCountries.map(country => [country, annual(ppp, country)]))
  const baseRank = rankAt(rankings, baseYear)
  const endRank = rankAt(rankings, endYear)
  const scenario = (value: number, cumulativeIntl: number) => ({
    value,
    gapPerCapita:value - last.observed,
    gapReaisPerCapita:(value - last.observed) * pppFactor2021,
    gapPercent:(value / last.observed - 1) * 100,
    cumulativeIntl,
    cumulativeReais:cumulativeIntl * pppFactor2021,
  })
  return {
    baseYear, endYear, pppFactor2021, points,
    observed:{ realGdp:realGdp.get(endYear)!, realPerCapita:realPerCapita.get(endYear)!, pppPerCapita:last.observed },
    world:scenario(last.world, worldCumulativeIntl),
    peers:{ ...scenario(last.peers, peerCumulativeIntl), members:peers },
    rank:{ base:baseRank.rank, end:endRank.rank, baseCount:baseRank.count, endCount:endRank.count },
  }
}
