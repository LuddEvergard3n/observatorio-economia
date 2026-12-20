import type { Dataset, Observation } from './types'

export const historicalCountryIds = ['BRA', 'FIN', 'GRC', 'KOR', 'POL', 'EST'] as const

export interface HistoricalPackage { schemaVersion: number; generatedAt: string; datasets: Dataset[] }

export interface HistoricalRow {
  country: string
  start: number
  end: number
  growth: number
  startingRatioToBrazil: number
  populationMillions: number
  investmentShare: number
  manufacturingShare: number
}

/** Index finite annual observations by country and reject malformed source values. */
function observed(data: Dataset): Map<string, Map<number, number>> {
  if (data.schemaVersion !== 1 || data.series.length !== historicalCountryIds.length ||
      !data.provenance.some(item => item.url.includes('api.worldbank.org') && /^[a-f0-9]{64}$/.test(item.sha256)))
    throw new Error('O pacote histórico está incompleto ou sem proveniência verificável.')
  return new Map(historicalCountryIds.map(country => {
    const entries = data.series.filter(item => item.country === country)
    if (entries.length !== 1) throw new Error(`País ausente ou duplicado no pacote histórico: ${country}.`)
    const points = new Map<number, number>()
    for (const point of entries[0].observations) {
      if (!/^\d{4}$/.test(point.period) || point.value === null) continue
      const year = Number(point.period)
      if (year < 1990 || year > 2026 || !Number.isFinite(point.value) || point.value <= 0 || points.has(year))
        throw new Error(`Observação histórica inválida: ${country} ${point.period}.`)
      points.set(year, point.value)
    }
    return [country, points]
  }))
}

/** Find years with observations for every country in the selected measure. */
function commonYears(series: Map<string, Map<number, number>>): number[] {
  return [...series.get('BRA')!.keys()].filter(year => historicalCountryIds.every(country => series.get(country)!.has(year))).sort((a, b) => a - b)
}

/** Compare levels, growth, scale and structure only at observed common years. */
export function calculateHistoricalTrajectories(pkg: HistoricalPackage) {
  if (pkg.schemaVersion !== 1 || pkg.datasets?.length !== 4) throw new Error('O pacote histórico tem formato incompatível.')
  const datasets = new Map(pkg.datasets.map(dataset => [dataset.id, dataset]))
  const ids = ['gdp-ppp', 'population', 'investment', 'manufacturing-value']
  if (datasets.size !== ids.length || ids.some(id => !datasets.has(id))) throw new Error('O pacote histórico não contém todas as medidas.')
  const values = new Map(ids.map(id => [id, observed(datasets.get(id)!)]))
  const data = datasets.get('gdp-ppp')!
  const series = values.get('gdp-ppp')!
  const common = commonYears(series)
  if (common.length < 20) throw new Error('A comparação histórica exige ao menos 20 anos comuns observados.')
  const startYear = common[0]
  const endYear = common.at(-1)!
  const contextYears = ids.map(id => commonYears(values.get(id)!))
  const contextYear = contextYears[0].find(year => contextYears.every(years => years.includes(year)))
  if (contextYear === undefined) throw new Error('Não há ano comum para escala e estrutura produtiva.')
  const brazilStart = series.get('BRA')!.get(startYear)!
  const rows: HistoricalRow[] = historicalCountryIds.map(country => {
    const points = series.get(country)!
    const start = points.get(startYear)!
    const end = points.get(endYear)!
    return { country, start, end, growth:(end / start - 1) * 100, startingRatioToBrazil:start / brazilStart,
      populationMillions:values.get('population')!.get(country)!.get(contextYear)! / 1_000_000,
      investmentShare:values.get('investment')!.get(country)!.get(contextYear)!,
      manufacturingShare:values.get('manufacturing-value')!.get(country)!.get(contextYear)! }
  })
  const indexed: Dataset = {
    ...data, id:'historical-gdp-ppp-index', sourceNote:'Each country is reindexed to 100 in the first common observed year.',
    series:historicalCountryIds.map(country => ({ country, observations:Array.from({ length:endYear - startYear + 1 }, (_, index): Observation => {
      const year = startYear + index
      const value = series.get(country)!.get(year)
      return { period:String(year), value:value === undefined ? null : value / series.get(country)!.get(startYear)! * 100, status:value === undefined ? 'missing' : 'derived' }
    }) }))
  }
  return { startYear, endYear, contextYear, rows, levels:data, indexed }
}
