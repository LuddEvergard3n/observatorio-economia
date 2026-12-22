import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowUpRight, Globe2, Info } from 'lucide-react'
import { getEarlyTrajectories, getHistoricalTrajectories } from '@/lib/data'
import { number } from '@/lib/format'
import { calculateHistoricalTrajectories, earlyDataset, type EarlyTrajectories, type HistoricalPackage } from '@/lib/historicalTrajectories'
import type { Country, Manifest } from '@/lib/types'
import { localizedCountry, useTranslation } from '@/lib/i18n'

const Chart = lazy(() => import('@/components/Chart'))
type Cohort = { title: string; description: string; ids: string[] }

const cohorts: Cohort[] = [
  { title: 'Escala', description: 'Estados Unidos funciona como referência de tamanho total, mercado interno e população. Isso não o torna um par automático para renda por habitante ou instituições.', ids: ['BRA', 'USA'] },
  { title: 'América Latina', description: 'Chile, México, Colômbia, Peru, Argentina, Paraguai e Uruguai formam um conjunto regional com diferenças de tamanho, renda e estrutura que precisam permanecer visíveis.', ids: ['BRA', 'CHL', 'MEX', 'COL', 'PER', 'ARG', 'PRY', 'URY'] },
  { title: 'Transformação', description: 'Finlândia, Coreia do Sul, Polônia e Estônia entram na série histórica. Os níveis iniciais deixam claro quais estavam próximos do Brasil em 1990; nenhum caso é tratado como par automático.', ids: ['BRA', 'FIN', 'KOR', 'POL', 'EST'] },
  { title: 'Crise de demanda e dívida', description: 'A Grécia entra como caso de crise. PIB por pessoa mostra a trajetória, mas não mede sozinho crédito, déficit ou solvência.', ids: ['BRA', 'GRC'] },
]

/** Frame fair country comparisons without presenting a selected success story as causal proof. */
export function TrajectoriesPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const [pkg, setPackage] = useState<HistoricalPackage | null>(null)
  const [early, setEarly] = useState<EarlyTrajectories | null>(null)
  const [earlyError, setEarlyError] = useState('')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setPackage(null)
    setError(null)
    getHistoricalTrajectories(manifest.generatedAt).then(value => { if (active) setPackage(value) }).catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [manifest.generatedAt])
  useEffect(() => {
    let active = true
    getEarlyTrajectories().then(value => { if (active) setEarly(value) }).catch(reason => { if (active) setEarlyError(String(reason.message)) })
    return () => { active = false }
  }, [])
  let analysis: ReturnType<typeof calculateHistoricalTrajectories> | null = null
  let calculationError: string | null = null
  if (pkg) try { analysis = calculateHistoricalTrajectories(pkg) } catch (reason) { calculationError = String(reason instanceof Error ? reason.message : reason) }
  const visibleError = error ?? calculationError
  let earlySeries: ReturnType<typeof earlyDataset> | null = null
  let earlyCalculationError = ''
  if (early) try { earlySeries = earlyDataset(early) } catch (reason) { earlyCalculationError = String(reason instanceof Error ? reason.message : reason) }
  const peers: Country[] = [
    { id:'BRA', name:'Brasil', region:'América do Sul', color:'#116b58' },
    { id:'FIN', name:'Finlândia', region:'Europa', color:'#4c6ca8' },
    { id:'GRC', name:'Grécia', region:'Europa', color:'#b05870' },
    { id:'KOR', name:'Coreia do Sul', region:'Ásia', color:'#c56b36' },
    { id:'POL', name:'Polônia', region:'Europa', color:'#758c37' },
    { id:'EST', name:'Estônia', region:'Europa', color:'#8b7db8' },
  ]
  const peerNames = new Map(peers.map(country => [country.id, localizedCountry(locale, country.id, country.name)]))
  const names = new Map(manifest.countries.map(country => [country.id, localizedCountry(locale, country.id, country.name)]))
  const englishCohorts = [
    ['Scale','The United States is a reference for total size, domestic market and population, but not automatically for income per person or institutions.'],
    ['Latin America','Chile, Mexico, Colombia, Peru, Argentina, Paraguay and Uruguay form a regional group whose differences in size, income and structure must stay visible.'],
    ['Transformation','Finland, South Korea, Poland and Estonia are included in the historical series. Starting levels show which countries were near Brazil in 1990; none is treated as an automatic peer.'],
    ['Demand and debt crisis','Greece is included as a crisis case. GDP per person shows the path but does not measure credit, deficits or solvency on its own.'],
  ]
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'HISTORICAL COMPARISON' : 'COMPARAÇÃO HISTÓRICA'}</div><h1>{english ? 'Development trajectories' : 'Trajetórias de desenvolvimento'}</h1><p>{english ? 'Brazil can be compared by scale, regional structure, starting point and type of crisis. Each reference answers a different question.' : 'O Brasil pode ser comparado por escala, estrutura regional, ponto de partida e tipo de crise. Cada referência responde a uma pergunta diferente.'}</p></div><Globe2 size={22}/></div>
    <section className="panel prose-content"><h2>{english ? 'Comparison rule' : 'Regra de comparação'}</h2><p>{english ? 'No single country is the correct Brazil. The United States represents scale; Latin American countries provide regional context; transformation cases show changes in trajectory; crisis cases reveal what credit-financed consumption can conceal.' : 'Não existe um país único que seja “o Brasil correto”. Estados Unidos mede escala; países latino-americanos ajudam a controlar contexto regional; casos de transformação ajudam a investigar mudanças de trajetória; e casos de crise mostram o que o consumo financiado pode esconder.'}</p><p>{english ? 'Historical comparison is descriptive evidence. It cannot prove that one policy caused a published result.' : 'A comparação histórica é evidência descritiva. Ela não prova que uma política isolada causou o resultado publicado.'}</p></section>
    <section className="policy-grid trajectories-grid" aria-label={english ? 'Comparison groups' : 'Grupos de comparação'}>{cohorts.map((cohort, index) => <article className="panel prose-content" key={cohort.title}><div className="eyebrow">{index < 2 ? (english ? 'MAIN CATALOG' : 'CATÁLOGO PRINCIPAL') : (english ? 'HISTORICAL SNAPSHOT' : 'RECORTE HISTÓRICO')}</div><h2>{english ? englishCohorts[index][0] : cohort.title}</h2><p>{english ? englishCohorts[index][1] : cohort.description}</p><p className="small-note">{cohort.ids.map(id => names.get(id) ?? peerNames.get(id) ?? id).join(' · ')}</p><a className="text-link" href={index < 2 ? `#compare?indicator=gdp-ppp&countries=${cohort.ids.join(',')}&from=1990&to=2025` : '#trajectories-data'}>{index < 2 ? (english ? 'Open the main comparison' : 'Abrir comparação geral') : (english ? 'View historical data below' : 'Ver dados históricos abaixo')} <ArrowUpRight size={13}/></a></article>)}</section>
    <section className="panel trajectories-data"><div className="panel-heading"><div><div className="eyebrow">{english ? 'BEFORE 1990 · HISTORICAL ESTIMATES' : 'ANTES DE 1990 · ESTIMATIVAS HISTÓRICAS'}</div><h2>{english ? 'The earlier starting points' : 'Os pontos de partida anteriores'}</h2><p>{english ? 'Maddison Project 2023 estimates GDP per person in 2011 international dollars. Coverage differs by country and must not be joined numerically to the WDI series below.' : 'O Maddison Project 2023 estima o PIB por habitante em dólares internacionais de 2011. A cobertura varia por país e não deve ser emendada numericamente à série WDI abaixo.'}</p></div><Globe2 size={20}/></div>
      {earlyError || earlyCalculationError ? <div className="notice warning" role="alert">{earlyError || earlyCalculationError}</div> : !earlySeries ? <div className="chart-loading" role="status">{english ? 'Loading historical estimates…' : 'Carregando estimativas históricas…'}</div> : <>
        <Suspense fallback={<div className="chart-loading"/>}><Chart data={earlySeries} definition={{ ...manifest.indicators.find(item => item.definition.id === 'gdp-ppp')!.definition, id:'maddison-gdppc', unit:english ? '2011 international dollars' : 'dólares internacionais de 2011' }} countries={peers} from={1900} to={1989} dark={dark} height={410}/></Suspense>
        <div className="table-scroll"><table className="data-table trajectories-table"><caption>{english ? 'Selected historical estimates · 2011 international dollars' : 'Estimativas históricas selecionadas · dólares internacionais de 2011'}</caption><thead><tr><th>{english ? 'Country' : 'País'}</th>{[1900,1950,1960,1970,1980,1989].map(year => <th key={year}>{year}</th>)}</tr></thead><tbody>{earlySeries.series.map(series => <tr key={series.country}><th>{peerNames.get(series.country)}</th>{[1900,1950,1960,1970,1980,1989].map(year => <td key={year}>{series.observations.find(point => point.period === String(year))?.value ? number(series.observations.find(point => point.period === String(year))!.value,0) : '—'}</td>)}</tr>)}</tbody></table></div>
        <p className="small-note">{english ? 'Source and original file fingerprint:' : 'Fonte e impressão digital do arquivo original:'} <a href={early!.sourceUrl} target="_blank" rel="noreferrer">Maddison Project Database 2023</a> · SHA-256 <code>{early!.sourceSha256}</code>. {english ? 'These are reconstructed historical estimates, especially uncertain for older years and changing borders.' : 'São estimativas históricas reconstruídas, especialmente incertas nos anos antigos e em mudanças de fronteira.'}</p>
      </>}
    </section>
    <section id="trajectories-data" className="panel trajectories-data"><div className="panel-heading"><div><div className="eyebrow">{english ? 'SAME PUBLISHED YEARS' : 'MESMOS ANOS PUBLICADOS'}</div><h2>{english ? 'Starting level and subsequent path' : 'Ponto de partida e trajetória posterior'}</h2><p>{english ? 'The six countries use the same WDI measure: GDP per person at 2021 PPP, in constant international dollars.' : 'Os seis países usam a mesma medida WDI: PIB por habitante em PPC de 2021, em dólares internacionais constantes.'}</p></div><Globe2 size={20}/></div>
      {visibleError ? <div className="notice warning" role="alert">{visibleError}</div> : !analysis ? <div className="chart-loading" role="status">{english ? 'Loading historical series…' : 'Carregando séries históricas…'}</div> : <>
        <div className="trajectories-chart-title"><h3>{english ? `Published levels · ${analysis.startYear}–${analysis.endYear}` : `Níveis publicados · ${analysis.startYear}–${analysis.endYear}`}</h3><p>{english ? 'Absolute levels reveal whether a country actually started near Brazil.' : 'Os níveis absolutos mostram se um país partiu de patamar próximo ao Brasil.'}</p></div>
        <Suspense fallback={<div className="chart-loading">{english ? 'Preparing chart…' : 'Preparando gráfico…'}</div>}><Chart data={analysis.levels} definition={manifest.indicators.find(item => item.definition.id === 'gdp-ppp')!.definition} countries={peers} from={analysis.startYear} to={analysis.endYear} dark={dark} height={410}/></Suspense>
        <div className="table-scroll"><table className="data-table trajectories-table"><caption>{english ? 'Common starting and ending levels in 2021 international dollars' : 'Níveis inicial e final comuns em dólares internacionais de 2021'}</caption><thead><tr><th>{english ? 'Country' : 'País'}</th><th>{analysis.startYear}</th><th>{english ? 'Start / Brazil' : 'Início / Brasil'}</th><th>{analysis.endYear}</th><th>{english ? 'Cumulative growth' : 'Crescimento acumulado'}</th></tr></thead><tbody>{analysis.rows.map(row => <tr key={row.country}><th>{peerNames.get(row.country)}</th><td>Int$ {number(row.start,0)}</td><td>{number(row.startingRatioToBrazil,2)}×</td><td>Int$ {number(row.end,0)}</td><td>{number(row.growth,1)}%</td></tr>)}</tbody></table></div>
        <div className="trajectories-chart-title"><h3>{english ? `Growth with the same index base · ${analysis.startYear} = 100` : `Crescimento com a mesma base de índice · ${analysis.startYear} = 100`}</h3><p>{english ? 'This isolates each country’s own growth after the starting year; it does not erase the income gaps shown above.' : 'Isso isola o crescimento de cada país após o ano inicial; não apaga as diferenças de renda mostradas acima.'}</p></div>
        <Suspense fallback={<div className="chart-loading">{english ? 'Preparing chart…' : 'Preparando gráfico…'}</div>}><Chart data={analysis.indexed} definition={{ ...manifest.indicators.find(item => item.definition.id === 'gdp-ppp')!.definition, id:'historical-gdp-ppp-index', name:english ? 'GDP per capita growth index' : 'Índice de crescimento do PIB por habitante', unit:`${analysis.startYear} = 100` }} countries={peers} from={analysis.startYear} to={analysis.endYear} dark={dark} height={410}/></Suspense>
        <div className="trajectories-chart-title"><h3>{english ? `Scale and production structure · ${analysis.contextYear}` : `Escala e estrutura produtiva · ${analysis.contextYear}`}</h3><p>{english ? 'Population, investment and manufacturing shares have a later first common year. They are shown separately rather than backfilled to 1990.' : 'População, investimento e participação da transformação têm um primeiro ano comum posterior. São exibidos separadamente, sem preencher 1990 por hipótese.'}</p></div>
        <div className="table-scroll"><table className="data-table trajectories-table"><caption>{english ? 'WDI context at the first common year for all four measures' : 'Contexto WDI no primeiro ano comum das quatro medidas'}</caption><thead><tr><th>{english ? 'Country' : 'País'}</th><th>{english ? 'Population · millions' : 'População · milhões'}</th><th>{english ? 'Investment · % of GDP' : 'Investimento · % do PIB'}</th><th>{english ? 'Manufacturing · % of GDP' : 'Transformação · % do PIB'}</th></tr></thead><tbody>{analysis.rows.map(row => <tr key={row.country}><th>{peerNames.get(row.country)}</th><td>{number(row.populationMillions,1)}</td><td>{number(row.investmentShare,1)}%</td><td>{number(row.manufacturingShare,1)}%</td></tr>)}</tbody></table></div>
      </>}
    </section>
    <section className="panel prose-content trajectories-method"><h2>{english ? 'What this comparison can establish' : 'O que esta comparação permite concluir'}</h2><p>{english ? 'A similar GDP per capita in one year is evidence of a similar measured income level, not of equal institutions, geography or living conditions. Finland was already substantially richer than Brazil in 1990. The separate Maddison estimates show earlier levels but do not turn the countries into identical starting peers.' : 'PIB por habitante próximo em um ano é evidência de renda média medida próxima, não de instituições, geografia ou condições de vida iguais. A Finlândia já era substancialmente mais rica que o Brasil em 1990. As estimativas separadas do Maddison mostram níveis anteriores, sem transformar os países em pares de partida idênticos.'}</p><p>{english ? 'The index compares published paths, not the effect of one policy. The Greek crisis can be seen in the GDP series, but explaining debt and external financing requires separate measures. WDI may revise past values after national-account or PPP updates.' : 'O índice compara trajetórias publicadas, não o efeito de uma política isolada. A crise grega aparece na série de PIB, mas explicar dívida e financiamento externo exige outras medidas. O WDI pode revisar valores passados após atualizações das contas nacionais ou da PPC.'}</p><p><Info size={14}/> {english ? 'Source: World Bank, World Development Indicators. Static package with retrieval date and SHA-256 hashes of the original API responses.' : 'Fonte: Banco Mundial, World Development Indicators. Pacote estático com data de coleta e hashes SHA-256 das respostas originais da API.'} <a href="https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD" target="_blank" rel="noreferrer">{english ? 'Open the source' : 'Abrir a fonte'} <ArrowUpRight size={13}/></a></p></section>
  </>
}
