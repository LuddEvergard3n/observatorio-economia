import type { Dataset, Observation } from './types'

export type RiskArea = 'activity' | 'households' | 'companies' | 'fiscal' | 'inflation' | 'external'
export type RiskState = 'slowdown' | 'neutral' | 'expansion' | 'unavailable'
export interface RiskSignal {
  id: string; area: RiskArea; name: string; sourceId: string; state: RiskState;
  value: number | null; period: string | null; unit: string; reading: string; rule: string;
}

export const riskDatasetIds = ['gdp-quarter-sa','ibc-br','industry','retail-volume','services-volume','investment','formal-jobs','unemployment','credit-default-households','credit-default-companies','income-commitment','selic','inflation-expectations-12m','usd','primary','interest-fiscal','international-reserves','current-account'] as const

const observations = (datasets: Map<string, Dataset>, id: string) => datasets.get(id)?.series.find(series => series.country === 'BRA')?.observations.filter(point => point.value !== null) ?? []
const last = (points: Observation[]) => points.at(-1)
const mean = (points: Observation[]) => points.length ? points.reduce((sum, point) => sum + point.value!, 0) / points.length : null
const state = (value: number | null, lower: number, upper: number, lowerState: RiskState = 'slowdown'): RiskState => value === null ? 'unavailable' : value <= lower + 1e-9 ? lowerState : value >= upper - 1e-9 ? (lowerState === 'slowdown' ? 'expansion' : 'slowdown') : 'neutral'
const signal = (id: string, area: RiskArea, name: string, sourceId: string, value: number | null, period: string | null, unit: string, result: RiskState, reading: string, rule: string): RiskSignal => ({ id, area, name, sourceId, value, period, unit, state:result, reading, rule })

/** Compare the latest three months with the preceding three without filling missing observations. */
function threeMonthChange(points: Observation[]) {
  if (points.length < 6) return null
  const current = mean(points.slice(-3)), previous = mean(points.slice(-6, -3))
  return current === null || previous === null || previous === 0 ? null : (current / previous - 1) * 100
}

/** Produce independent, inspectable signals; no composite probability or hidden weighting is used. */
export function evaluateRisk(datasets: Map<string, Dataset>): RiskSignal[] {
  const gdp = observations(datasets, 'gdp-quarter-sa'), ibc = observations(datasets, 'ibc-br'), industry = observations(datasets, 'industry')
  const retail = observations(datasets, 'retail-volume'), services = observations(datasets, 'services-volume'), investment = observations(datasets, 'investment')
  const jobs = observations(datasets, 'formal-jobs'), unemployment = observations(datasets, 'unemployment'), defaultPf = observations(datasets, 'credit-default-households')
  const defaultPj = observations(datasets, 'credit-default-companies'), commitment = observations(datasets, 'income-commitment'), selic = observations(datasets, 'selic')
  const expectations = observations(datasets, 'inflation-expectations-12m'), exchange = observations(datasets, 'usd'), primary = observations(datasets, 'primary')
  const interest = observations(datasets, 'interest-fiscal'), reserves = observations(datasets, 'international-reserves'), current = observations(datasets, 'current-account')
  const indexSignal = (id: string, area: RiskArea, name: string, sourceId: string, points: Observation[]) => {
    const change = threeMonthChange(points), point = last(points)
    return signal(id, area, name, sourceId, change, point?.period ?? null, '% em 3 meses', state(change, -0.3, 0.3), change === null ? 'Sem seis meses válidos para a comparação.' : 'Média dos 3 meses mais recentes contra os 3 anteriores.', '≤ −0,3% desaceleração; entre −0,3% e +0,3% neutro; ≥ +0,3% expansão.')
  }
  const pointChange = (points: Observation[], lag: number) => points.length > lag ? points.at(-1)!.value! - points.at(-(lag + 1))!.value! : null
  const percentChange = (points: Observation[], lag: number) => points.length > lag && points.at(-(lag + 1))!.value ? (points.at(-1)!.value! / points.at(-(lag + 1))!.value! - 1) * 100 : null
  const realRate = last(selic)?.value != null && last(expectations)?.value != null ? ((1 + last(selic)!.value! / 100) / (1 + last(expectations)!.value! / 100) - 1) * 100 : null
  const investmentChange = pointChange(investment, 1), unemploymentChange = pointChange(unemployment, 3), pfChange = pointChange(defaultPf, 3), pjChange = pointChange(defaultPj, 3)
  const jobsMean = mean(jobs.slice(-3)), exchangeChange = percentChange(exchange, 66), reserveChange = percentChange(reserves, 126)
  const currentNow = mean(current.slice(-3)), currentYearAgo = current.length >= 15 ? mean(current.slice(-15, -12)) : null
  const currentDifference = currentNow === null || currentYearAgo === null ? null : currentNow - currentYearAgo
  return [
    signal('gdp', 'activity', 'PIB trimestral dessazonalizado', 'gdp-quarter-sa', last(gdp)?.value ?? null, last(gdp)?.period ?? null, '% no trimestre', state(last(gdp)?.value ?? null, -0.1, 0.3), 'Variação contra o trimestre imediatamente anterior.', '≤ −0,1% desaceleração; de −0,1% a +0,3% neutro; ≥ +0,3% expansão.'),
    indexSignal('ibc', 'activity', 'IBC-Br', 'ibc-br', ibc), indexSignal('industry', 'activity', 'Produção industrial', 'industry', industry),
    indexSignal('retail', 'activity', 'Vendas do varejo', 'retail-volume', retail), indexSignal('services', 'activity', 'Volume de serviços', 'services-volume', services),
    signal('investment', 'companies', 'Investimento', 'investment', investmentChange, last(investment)?.period ?? null, 'p.p. em 1 ano', state(investmentChange, -0.3, 0.3), 'Mudança da FBCF como proporção do PIB entre os dois últimos anos disponíveis.', '≤ −0,3 p.p. desaceleração; entre −0,3 e +0,3 p.p. neutro; ≥ +0,3 p.p. expansão.'),
    signal('jobs', 'households', 'Emprego formal', 'formal-jobs', jobsMean, last(jobs)?.period ?? null, 'vínculos/mês', state(jobsMean, 0, 100000), 'Média do saldo de vínculos nos 3 meses mais recentes.', '≤ 0 desaceleração; de 0 a 100 mil neutro; ≥ 100 mil expansão.'),
    signal('unemployment', 'households', 'Desemprego', 'unemployment', unemploymentChange, last(unemployment)?.period ?? null, 'p.p. em 3 meses', state(unemploymentChange, -0.3, 0.3, 'expansion'), 'Mudança da taxa em três referências mensais.', 'Alta ≥ 0,3 p.p. desaceleração; intervalo neutro; queda ≥ 0,3 p.p. expansão.'),
    signal('default-pf', 'households', 'Inadimplência das famílias', 'credit-default-households', pfChange, last(defaultPf)?.period ?? null, 'p.p. em 3 meses', state(pfChange, -0.2, 0.2, 'expansion'), 'Mudança da parcela da carteira com atraso superior a 90 dias.', 'Alta ≥ 0,2 p.p. desaceleração; intervalo neutro; queda ≥ 0,2 p.p. expansão.'),
    signal('commitment', 'households', 'Comprometimento de renda', 'income-commitment', last(commitment)?.value ?? null, last(commitment)?.period ?? null, '% da renda', state(last(commitment)?.value ?? null, 22, 28, 'expansion'), 'Parcela da renda mensal destinada ao serviço da dívida.', '≥ 28% desaceleração; de 22% a 28% neutro; ≤ 22% expansão.'),
    signal('default-pj', 'companies', 'Inadimplência das empresas', 'credit-default-companies', pjChange, last(defaultPj)?.period ?? null, 'p.p. em 3 meses', state(pjChange, -0.2, 0.2, 'expansion'), 'Mudança da parcela da carteira com atraso superior a 90 dias.', 'Alta ≥ 0,2 p.p. desaceleração; intervalo neutro; queda ≥ 0,2 p.p. expansão.'),
    signal('real-rate', 'companies', 'Juros reais ex ante', 'selic', realRate, last(selic)?.period ?? null, '% ao ano', state(realRate, 2, 6, 'expansion'), 'Selic efetiva descontada da expectativa Focus de IPCA em 12 meses pela fórmula de Fisher.', '≥ 6% desaceleração; de 2% a 6% neutro; ≤ 2% expansão.'),
    signal('primary', 'fiscal', 'Resultado fiscal primário', 'primary', last(primary)?.value ?? null, last(primary)?.period ?? null, '% do PIB', state(last(primary)?.value ?? null, -1, 0), 'Resultado acumulado em 12 meses; positivo significa superávit.', '≤ −1% desaceleração; entre −1% e 0 neutro; ≥ 0 expansão.'),
    signal('interest-cost', 'fiscal', 'Custo dos juros da dívida', 'interest-fiscal', last(interest)?.value ?? null, last(interest)?.period ?? null, '% do PIB', state(last(interest)?.value ?? null, 5, 7, 'expansion'), 'Juros nominais do setor público acumulados em 12 meses.', '≥ 7% desaceleração; de 5% a 7% neutro; ≤ 5% expansão.'),
    signal('expectations', 'inflation', 'Expectativa de inflação', 'inflation-expectations-12m', last(expectations)?.value ?? null, last(expectations)?.period ?? null, '% em 12 meses', state(last(expectations)?.value ?? null, 3.5, 4.5, 'expansion'), 'Mediana suavizada da Focus para os 12 meses seguintes.', '≥ 4,5% desaceleração; de 3,5% a 4,5% neutro; ≤ 3,5% expansão.'),
    signal('exchange', 'external', 'Câmbio', 'usd', exchangeChange, last(exchange)?.period ?? null, '% em 3 meses', state(exchangeChange, -8, 8, 'expansion'), 'Variação da PTAX de venda em cerca de 3 meses úteis.', 'Alta ≥ 8% desaceleração; intervalo neutro; queda ≥ 8% expansão.'),
    signal('reserves', 'external', 'Reservas internacionais', 'international-reserves', reserveChange, last(reserves)?.period ?? null, '% em 6 meses', state(reserveChange, -5, 5), 'Variação do estoque no conceito liquidez em cerca de 6 meses úteis.', 'Queda ≥ 5% desaceleração; intervalo neutro; alta ≥ 5% expansão.'),
    signal('current-account', 'external', 'Transações correntes', 'current-account', currentDifference, last(current)?.period ?? null, 'US$ mi/mês', state(currentDifference, -2000, 2000), 'Diferença entre a média dos últimos 3 meses e a média dos mesmos meses um ano antes.', 'Piora ≥ US$ 2 bi/mês desaceleração; intervalo neutro; melhora ≥ US$ 2 bi/mês expansão.'),
  ]
}

export function summarizeRisk(signals: RiskSignal[]) {
  return signals.reduce((totals, item) => ({ ...totals, [item.state]: totals[item.state] + 1 }), { slowdown:0, neutral:0, expansion:0, unavailable:0 } as Record<RiskState, number>)
}
