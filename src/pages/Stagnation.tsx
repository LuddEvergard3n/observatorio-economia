import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowUpRight, Calculator, Info, Scale } from 'lucide-react'
import { StagnationChart } from '@/components/StagnationChart'
import { getDataset } from '@/lib/data'
import { number } from '@/lib/format'
import { calculateStagnation, stagnationDatasetIds, type StagnationAnalysis } from '@/lib/stagnation'
import { localizedCountry, useTranslation } from '@/lib/i18n'
import type { Dataset, Manifest } from '@/lib/types'

/** Format a large total in trillions while preserving its constant-value unit. */
function trillions(value: number): string { return number(value / 1_000_000_000_000, 2) }

/** Explain the observed path and two reproducible mechanical counterfactuals. */
export function StagnationPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale, t } = useTranslation()
  const [datasets, setDatasets] = useState<Map<string, Dataset> | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    Promise.all(stagnationDatasetIds.map(id => getDataset(id, manifest.generatedAt))).then(values => {
      if (active) setDatasets(new Map(values.map((dataset, index) => [stagnationDatasetIds[index], dataset])))
    }).catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [manifest.generatedAt])
  const result = useMemo<{ analysis: StagnationAnalysis | null; calculationError: string | null }>(() => {
    if (!datasets) return { analysis:null, calculationError:null }
    try { return { analysis:calculateStagnation(datasets, manifest.countries.map(country => country.id)), calculationError:null } }
    catch (reason) { return { analysis:null, calculationError:reason instanceof Error ? reason.message : String(reason) } }
  }, [datasets, manifest.countries])
  const analysis = result.analysis
  const visibleError = error ?? result.calculationError
  return <>
    <div className="page-intro"><div><div className="eyebrow">{t('stagnation.eyebrow')}</div><h1>{t('stagnation.title')}</h1><p>{t('stagnation.description')}</p></div><a className="button-link" href="https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD" target="_blank" rel="noreferrer">Série WDI <ArrowUpRight size={15}/></a></div>
    <div className="notice stagnation-caution"><Scale size={18}/><p><strong>Contrafactual mecânico, não atribuição causal.</strong> O cálculo responde “como seria o nível se o Brasil tivesse repetido outra trajetória de crescimento”. Ele não prova que toda a diferença foi causada por um governo, uma lei ou uma política.</p></div>
    {visibleError ? <div className="empty-state"><AlertTriangle size={30}/><h2>Não foi possível montar o cálculo</h2><p>{visibleError}</p></div> : !analysis ? <div className="chart-loading" role="status">Carregando séries e refazendo os cálculos...</div> : <>
      <section className="stagnation-hero" aria-labelledby="stagnation-result-title">
        <div><div className="eyebrow">QUANTO CUSTOU CRESCER POUCO?</div><h2 id="stagnation-result-title">A renda média seria {number(analysis.world.gapPercent, 1)}% maior</h2><p>Se o PIB por habitante brasileiro tivesse acompanhado a trajetória mundial entre {analysis.baseYear} e {analysis.endYear}, teria chegado a Int$ {number(analysis.world.value, 0)}, em vez de Int$ {number(analysis.observed.pppPerCapita, 0)}.</p></div>
        <dl><div><dt>Diferença por habitante</dt><dd>Int$ {number(analysis.world.gapPerCapita, 0)}</dd></div><div><dt>Equivalente em reais de 2021</dt><dd>R$ {number(analysis.world.gapReaisPerCapita, 0)}</dd></div></dl>
      </section>
      <div className="stagnation-observed">
        <article><span>PIB real observado · {analysis.endYear}</span><strong>US$ {number(analysis.observed.realGdp, 2, true)}</strong><small>preços constantes de 2015</small></article>
        <article><span>PIB real por habitante</span><strong>US$ {number(analysis.observed.realPerCapita, 0)}</strong><small>preços constantes de 2015</small></article>
        <article><span>PIB por habitante em PPC</span><strong>Int$ {number(analysis.observed.pppPerCapita, 0)}</strong><small>preços internacionais de 2021</small></article>
        <article><span>Posição entre países acompanhados</span><strong>{analysis.rank.base}º → {analysis.rank.end}º</strong><small>{analysis.baseYear}: {analysis.rank.baseCount} países · {analysis.endYear}: {analysis.rank.endCount}</small></article>
      </div>
      <section className="panel stagnation-chart-panel"><div className="panel-heading"><div><div className="eyebrow">TRAJETÓRIAS REAPLICADAS AO MESMO PONTO DE PARTIDA</div><h2>Brasil observado e cenários mecânicos</h2><p>Todas as linhas começam no valor brasileiro de {analysis.baseYear}. Não há previsão nem interpolação de lacunas.</p></div></div><StagnationChart points={analysis.points} dark={dark}/></section>
      <div className="stagnation-scenarios">
        <section className="panel scenario-card world"><div className="scenario-heading"><div><span>Cenário 1</span><h2>Média mundial</h2></div><strong>+{number(analysis.world.gapPercent, 1)}%</strong></div><dl><div><dt>Nível em {analysis.endYear}</dt><dd>Int$ {number(analysis.world.value, 0)} / hab.</dd></div><div><dt>Lacuna anual por pessoa</dt><dd>Int$ {number(analysis.world.gapPerCapita, 0)} · R$ {number(analysis.world.gapReaisPerCapita, 0)}</dd></div><div><dt>Soma das diferenças anuais</dt><dd>Int$ {trillions(analysis.world.cumulativeIntl)} tri · R$ {trillions(analysis.world.cumulativeReais)} tri</dd></div></dl></section>
        <section className="panel scenario-card peers"><div className="scenario-heading"><div><span>Cenário 2</span><h2>Mediana dos comparáveis</h2></div><strong>+{number(analysis.peers.gapPercent, 1)}%</strong></div><dl><div><dt>Nível em {analysis.endYear}</dt><dd>Int$ {number(analysis.peers.value, 0)} / hab.</dd></div><div><dt>Lacuna anual por pessoa</dt><dd>Int$ {number(analysis.peers.gapPerCapita, 0)} · R$ {number(analysis.peers.gapReaisPerCapita, 0)}</dd></div><div><dt>Soma das diferenças anuais</dt><dd>Int$ {trillions(analysis.peers.cumulativeIntl)} tri · R$ {trillions(analysis.peers.cumulativeReais)} tri</dd></div></dl></section>
      </div>
      <section className="panel peer-table-panel"><div className="panel-heading"><div><div className="eyebrow">TESTE COM CADA COMPARÁVEL</div><h2>Quanto daria ao repetir a trajetória de cada país</h2><p>A mediana reduz a influência de extremos. O México permanece no quadro mesmo com desempenho inferior ao brasileiro.</p></div></div><div className="table-scroll"><table className="peer-table"><thead><tr><th>País</th><th>Crescimento {analysis.baseYear}–{analysis.endYear}</th><th>Brasil no mesmo ritmo</th><th>Diferença ante o observado</th></tr></thead><tbody>{analysis.peers.members.map(item => <tr key={item.country}><th>{localizedCountry(locale, item.country, manifest.countries.find(country => country.id === item.country)?.name ?? item.country)}</th><td>{number(item.growth, 1)}%</td><td>Int$ {number(item.value, 0)}</td><td>{item.gapPercent >= 0 ? '+' : ''}{number(item.gapPercent, 1)}%</td></tr>)}</tbody></table></div></section>
      <section className="panel stagnation-method"><div className="panel-heading"><div><div className="eyebrow">CÁLCULO ABERTO</div><h2>Como o contrafactual é construído</h2></div><Calculator size={20}/></div><ol><li><strong>Ponto de partida.</strong> O valor brasileiro em {analysis.baseYear} é mantido em todos os cenários.</li><li><strong>Trajetória.</strong> Para cada ano, o Cairu multiplica esse valor pelo crescimento acumulado do mundo ou pela mediana dos sete comparáveis.</li><li><strong>Lacuna anual.</strong> Subtrai-se o valor brasileiro observado do valor contrafactual. O percentual compara os dois níveis no ano final.</li><li><strong>Soma acumulada.</strong> Cada lacuna por habitante é multiplicada pela população do ano e somada. É um fluxo mecânico de produção, não saldo bancário nem patrimônio perdido.</li><li><strong>Conversão.</strong> Int$ constantes de 2021 são convertidos pelo fator PPC brasileiro de 2021, R$ {number(analysis.pppFactor2021, 3)} por Int$. Não se usa o dólar comercial.</li></ol></section>
      <div className="notice"><Info size={18}/><p><strong>Limites.</strong> PIB por habitante é média, não renda domiciliar nem mediana salarial. Países têm estruturas e choques diferentes. Revisões do WDI e da rodada PPC podem alterar toda a série; os resultados são refeitos quando os arquivos publicados são atualizados.</p></div>
    </>}
  </>
}
