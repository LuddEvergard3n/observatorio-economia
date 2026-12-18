import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { ArrowDownUp, ExternalLink, Info, MapPinned, Scale, TableProperties } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { stateFiscalSnapshot, stateFiscalYear } from '@/content/stateFiscal'
import { useStateRegions } from '@/lib/data'
import { closestStates, latestStateValue, rankStates, regionalMetrics } from '@/lib/stateRegions'
import { number } from '@/lib/format'
import type { Manifest, StateMetric } from '@/lib/types'

const StateMap = lazy(() => import('@/components/StateRegionalCharts').then(module => ({ default: module.StateMap })))
const StateTrend = lazy(() => import('@/components/StateRegionalCharts').then(module => ({ default: module.StateTrend })))

const coverage = [
  ['gdp-total', 'PIB total', 'disponível'], ['gdp-per-capita', 'PIB por habitante', 'disponível'], ['gdp-growth', 'Crescimento real', 'disponível'],
  ['median-income', 'Renda mediana', 'disponível'], ['unemployment', 'Desemprego', 'disponível'], ['informality', 'Informalidade', 'disponível'],
  ['poverty', 'Pobreza', 'disponível'], ['federal-revenue', 'Arrecadação federal', 'disponível'], ['federal-transfers', 'Transferências da União', 'disponível'],
  ['sanitation', 'Saneamento', 'disponível'], ['homicide', 'Homicídios', 'disponível'], ['ideb', 'Educação básica', 'disponível'],
  ['state-debt', 'Dívida estadual', 'conector em validação'], ['personnel', 'Gasto com pessoal', 'conector em validação'],
  ['dec', 'DEC', 'agregação estadual em validação'], ['fec', 'FEC', 'agregação estadual em validação'],
  ['roads', 'Rodovias pavimentadas', 'base comparável pendente'], ['business', 'Abertura e fechamento de empresas', 'conector mensal em validação'],
] as const

function decimals(metric: StateMetric, value: number) { return metric.id === 'gdp-total' || metric.id.startsWith('federal-') || Math.abs(value) >= 100 ? 0 : Math.abs(value) < 10 ? 2 : 1 }

/** Expose regional differences without pretending that incomparable publication calendars are simultaneous. */
export function StatesPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { data, error, loading } = useStateRegions(manifest.generatedAt)
  const [metricId, setMetricId] = useState('gdp-per-capita')
  const [selected, setSelected] = useState('SP')
  const selectState = useCallback((uf: string) => setSelected(uf), [])
  const metrics = useMemo(() => data ? regionalMetrics(data) : [], [data])
  const metric = metrics.find(item => item.id === metricId) ?? metrics[0]
  const ranked = useMemo(() => data && metric ? rankStates(data, metric) : [], [data, metric])
  const peers = useMemo(() => data && metric ? closestStates(data, metric, selected) : [], [data, metric, selected])
  const compared = [selected, ...peers]
  if (loading) return <div className="initial-loading" role="status"><MapPinned/><h1>Carregando os estados</h1><p>Organizando séries oficiais com anos de referência próprios.</p></div>
  if (error || !data || !metric) return <div className="empty-state fatal-error"><MapPinned/><h1>O módulo estadual não pôde ser carregado</h1><p>{error}</p></div>
  const state = data.states.find(item => item.uf === selected) ?? data.states[0]
  const fiscal = stateFiscalSnapshot.find(item => item.uf === selected)!
  const fiscalDifference = fiscal.transferMillions - fiscal.revenueMillions
  const position = ranked.findIndex(item => item.uf === selected) + 1
  const selectedPoint = latestStateValue(metric, selected)
  const snapshotIds = ['gdp-per-capita', 'median-income', 'unemployment', 'informality', 'poverty', 'homicide']
  const comparisonIds = ['gdp-per-capita', 'median-income', 'unemployment', 'poverty', 'ideb']
  return <>
    <div className="page-intro state-page-intro"><div><div className="eyebrow">BRASIL POR ESTADO</div><h1>Médias nacionais escondem Brasis diferentes</h1><p>Mapa, ranking e séries das 27 unidades da Federação. Cada indicador preserva seu próprio período de referência; o Cairu não apresenta anos diferentes como se fossem a mesma fotografia.</p></div><Badge variant="outline">12 indicadores publicados</Badge></div>
    <div className="notice state-method-notice"><Info size={18}/><p><strong>Leia o ano antes do ranking.</strong> PIB, PNAD, Censo, ODS e dados fiscais têm calendários distintos. Ausência de valor significa “não disponível”, nunca zero.</p></div>

    <section className="panel state-control-panel" aria-label="Escolha do indicador e do estado">
      <label><span>Indicador do mapa</span><select value={metric.id} onChange={event => setMetricId(event.target.value)}>{metrics.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
      <label><span>Estado em foco</span><select value={selected} onChange={event => setSelected(event.target.value)}>{data.states.map(item => <option value={item.uf} key={item.uf}>{item.uf} · {item.name}</option>)}</select></label>
      <div><span>Último valor disponível</span><strong>{selectedPoint?.value === null || !selectedPoint ? 'Sem dado' : `${number(selectedPoint.value, decimals(metric, selectedPoint.value))} ${metric.unit}`}</strong><small>{selectedPoint?.period ?? '—'} · posição {position || '—'} de 27</small></div>
    </section>

    <div className="state-map-layout">
      <section className="panel state-map-panel" aria-labelledby="state-map-title"><div className="panel-heading"><div><div className="eyebrow">MAPA COROPLÉTICO</div><h2 id="state-map-title">{metric.name}</h2><p>{metric.note}</p></div><MapPinned size={20}/></div><Suspense fallback={<div className="chart-loading">Preparando mapa…</div>}><StateMap data={data} metric={metric} selected={selected} dark={dark} onSelect={selectState}/></Suspense><div className="state-source-line"><span>{metric.unit} · último valor de cada UF</span><a href={metric.sourceUrl} target="_blank" rel="noreferrer">{metric.source} <ExternalLink size={11}/></a></div></section>
      <section className="panel state-ranking" aria-labelledby="state-ranking-title"><div className="panel-heading"><div><div className="eyebrow">RANKING</div><h2 id="state-ranking-title">27 unidades da Federação</h2><p>{metric.direction === 'lower' ? 'Menor valor aparece primeiro.' : metric.direction === 'higher' ? 'Maior valor aparece primeiro.' : 'Ordenado do maior para o menor, sem juízo de qualidade.'}</p></div><ArrowDownUp size={20}/></div><div className="state-ranking-scroll"><ol>{ranked.map((row, index) => <li className={row.uf === selected ? 'selected' : ''} key={row.uf}><button onClick={() => setSelected(row.uf)}><span className="state-rank-number">{index + 1}</span><span className="state-rank-name"><strong>{row.uf}</strong><small>{row.name}</small></span><span className="state-rank-value">{row.point?.value === null || !row.point ? '—' : number(row.point.value, decimals(metric, row.point.value))}<small>{row.point?.period}</small></span></button></li>)}</ol></div></section>
    </div>

    <section className="state-snapshot" aria-label={`Retrato de ${state.name}`}>{snapshotIds.map(id => { const item = metrics.find(candidate => candidate.id === id)!; const point = latestStateValue(item, selected); return <article className="panel" key={id}><span>{item.name}</span><strong>{point?.value === null || !point ? '—' : number(point.value, decimals(item, point.value))}</strong><small>{item.unit} · {point?.period ?? 'sem dado'}</small></article> })}</section>

    <section className="panel state-trend-panel" aria-labelledby="state-trend-title"><div className="panel-heading"><div><div className="eyebrow">EVOLUÇÃO HISTÓRICA</div><h2 id="state-trend-title">{state.name} e valores estaduais próximos</h2><p>Os pares são escolhidos pela menor distância no último valor de <strong>{metric.name}</strong>. Isso facilita a leitura, mas não prova que tenham estrutura econômica semelhante.</p></div><TableProperties size={20}/></div><Suspense fallback={<div className="chart-loading">Preparando série…</div>}><StateTrend data={data} metric={metric} states={compared} dark={dark}/></Suspense></section>

    <section className="panel state-peer-panel" aria-labelledby="state-peer-title"><div className="panel-heading"><div><div className="eyebrow">COMPARAÇÃO</div><h2 id="state-peer-title">{compared.join(' · ')}</h2><p>Os valores mantêm o último ano disponível de cada indicador; o período aparece ao lado para impedir falsa simultaneidade.</p></div><Scale size={20}/></div><div className="state-table-wrap"><table><thead><tr><th>Indicador</th>{compared.map(uf => <th key={uf}>{uf}</th>)}</tr></thead><tbody>{comparisonIds.map(id => { const item = metrics.find(candidate => candidate.id === id)!; return <tr key={id}><th>{item.name}<small>{item.unit}</small></th>{compared.map(uf => { const point = latestStateValue(item, uf); return <td key={uf}>{point?.value === null || !point ? '—' : number(point.value, decimals(item, point.value))}<small>{point?.period}</small></td>})}</tr> })}</tbody></table></div></section>

    <section className="panel state-fiscal-balance" aria-labelledby="state-fiscal-title"><div className="panel-heading"><div><div className="eyebrow">ARRECADA VERSUS RECEBE</div><h2 id="state-fiscal-title">{state.name} · recorte fiscal federal de {stateFiscalYear}</h2><p>Comparação contábil entre arrecadação federal registrada na UF e transferências da União. Não é “saldo do estado com Brasília”: faltam incidência econômica, previdência, compras, folha federal, investimento direto e outras despesas.</p></div><Scale size={20}/></div><div className="state-fiscal-numbers"><div><span>Arrecadação federal</span><strong>R$ {number(fiscal.revenueMillions / 1000, 1)} bi</strong></div><div><span>Transferências</span><strong>R$ {number(fiscal.transferMillions / 1000, 1)} bi</strong></div><div><span>Diferença contábil</span><strong className={fiscalDifference >= 0 ? 'positive' : 'negative'}>{fiscalDifference >= 0 ? '+' : '−'} R$ {number(Math.abs(fiscalDifference) / 1000, 1)} bi</strong></div><div><span>Transferências / arrecadação</span><strong>{number(fiscal.transferMillions / fiscal.revenueMillions * 100, 1)}%</strong></div></div><div className="state-source-line"><span>Valores nominais; metodologia e territorialização próprias de cada base.</span><div><a href="https://www.gov.br/receitafederal/dados/arrecadacao-estado.csv/view" target="_blank" rel="noreferrer">Receita Federal <ExternalLink size={11}/></a><a href="https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-da-uniao-total-por-estado" target="_blank" rel="noreferrer">Tesouro Nacional <ExternalLink size={11}/></a></div></div></section>

    <section className="panel state-coverage" aria-labelledby="state-coverage-title"><div className="panel-heading"><div><div className="eyebrow">COBERTURA</div><h2 id="state-coverage-title">O que já está publicado e o que ainda está em validação</h2><p>O módulo só libera um indicador no mapa depois de validar conceito, unidade territorial, período e cobertura das 27 UFs.</p></div><TableProperties size={20}/></div><div className="state-coverage-grid">{coverage.map(([id, name, status]) => <article key={id} className={status === 'disponível' ? 'ready' : 'pending'}><span>{name}</span><strong>{status}</strong></article>)}</div><div className="state-coverage-note"><Info size={15}/><p>Próximos conectores: Siconfi para dívida e pessoal; ANEEL para DEC/FEC; DNIT/CNT com conceito rodoviário definido; Mapa de Empresas para aberturas e baixas. Eles não foram preenchidos com aproximações.</p></div></section>
  </>
}
