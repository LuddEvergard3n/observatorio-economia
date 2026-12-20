import { Info, WalletCards } from 'lucide-react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { localizedIndicator, localizedUnit, useTranslation } from '@/lib/i18n'
import { getDataset } from '@/lib/data'
import { number, period } from '@/lib/format'
import { solvencyMonthlyIds, solvencyMonthlyValues } from '@/lib/solvency'
import type { Dataset, Manifest } from '@/lib/types'
import { useEffect, useMemo, useState } from 'react'

const ids = ['gdp-quarter-sa', 'retail-volume', 'household-income-median', 'household-debt', 'income-commitment', 'credit-default-households', 'credit-rate']

/** Explain why visible consumption must be read together with income, credit and debt service. */
export function SolvencyPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [selectedId, setSelectedId] = useState(entries[0]?.definition.id ?? '')
  const [selectedMonth, setSelectedMonth] = useState('')
  const [datasets, setDatasets] = useState<Map<string, Dataset> | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setDatasets(null)
    setLoadError(null)
    Promise.all(solvencyMonthlyIds.map(id => getDataset(id, manifest.generatedAt))).then(values => {
      if (active) setDatasets(new Map(values.map((value, index) => [solvencyMonthlyIds[index], value])))
    }).catch(reason => { if (active) setLoadError(String(reason instanceof Error ? reason.message : reason)) })
    return () => { active = false }
  }, [manifest.generatedAt])
  const alignment = useMemo(() => {
    if (!datasets) return { data:null, error:null }
    try { return { data:solvencyMonthlyValues(datasets), error:null } }
    catch (reason) { return { data:null, error:String(reason instanceof Error ? reason.message : reason) } }
  }, [datasets])
  const month = alignment.data?.periods.includes(selectedMonth) ? selectedMonth : alignment.data?.periods[0]
  const previousMonth = month ? `${Number(month.slice(0, 4)) - 1}${month.slice(4)}` : ''
  const entry = entries.find(item => item.definition.id === selectedId) ?? entries[0]
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  return <>
    <div className="page-intro"><div><h1>{english ? 'Consumption is not solvency' : 'Consumo não é solvência'}</h1><p>{english ? 'Busy shops show current spending. To assess sustainability, examine income, credit, interest, defaults and production.' : 'Comércio movimentado mostra gasto no presente. Para saber se a economia é sustentável, é preciso observar renda, crédito, juros, inadimplência e produção.'}</p></div><WalletCards size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'A full shop is not a balance sheet.' : 'Uma loja cheia não é um balanço patrimonial.'}</strong> {english ? 'Spending may be funded by income, savings, transfers, credit or rolled-over debt. These behave differently when rates rise or credit tightens.' : 'O consumo pode ser sustentado por renda, poupança, transferência, crédito ou dívida rolada. Esses mecanismos têm efeitos diferentes quando os juros sobem ou o crédito seca.'}</p></div>
    <section className="panel prose-content"><h2>{english ? 'How to read this panel' : 'Como ler o painel'}</h2><p>{english ? 'Indebtedness is debt stock relative to reference income. Debt service burden is the share of monthly income used for payments. Defaults measure arrears; retail measures sales. These series are not interchangeable.' : 'Endividamento é o estoque da dívida em relação à renda de referência. Comprometimento é a parcela da renda mensal destinada ao serviço da dívida. Inadimplência mede atrasos, enquanto varejo mede vendas. Nenhuma dessas séries substitui as outras.'}</p><p>{english ? 'Together they describe vulnerability, not an automatic collapse forecast. Interpretation must account for coverage, lag, revisions and each series’ period.' : 'O conjunto descreve vulnerabilidade e não produz uma previsão automática de quebra. A interpretação precisa considerar cobertura, defasagem, revisões e o período de cada série.'}</p></section>
    <section className="panel solvency-cross" aria-labelledby="solvency-cross-title"><div className="panel-heading"><div><div className="eyebrow">{english ? 'SAME REFERENCE MONTH' : 'MESMO MÊS DE REFERÊNCIA'}</div><h2 id="solvency-cross-title">{english ? 'Spending and financial pressure together' : 'Gasto e pressão financeira lado a lado'}</h2><p>{english ? 'Five published monthly series are aligned by reference month. Changes compare the same calendar month one year earlier.' : 'Cinco séries mensais publicadas são alinhadas pelo mês de referência. As variações comparam o mesmo mês do ano anterior.'}</p></div></div>
      {loadError || alignment.error ? <div className="notice warning" role="alert">{loadError ?? alignment.error}</div> : !alignment.data ? <div className="chart-loading" role="status">{english ? 'Loading monthly series…' : 'Carregando séries mensais…'}</div> : !month ? <div className="empty-state">{english ? 'No shared month is available.' : 'Não há mês comum disponível.'}</div> : <>
        <label className="solvency-month"><span>{english ? 'Reference month' : 'Mês de referência'}</span><select value={month} onChange={event => setSelectedMonth(event.target.value)}>{alignment.data.periods.map(value => <option value={value} key={value}>{period(value, 'monthly')}</option>)}</select></label>
        <div className="table-scroll"><table className="data-table solvency-cross-table"><caption>{english ? `Published values for ${period(month, 'monthly')}; comparison with ${period(previousMonth, 'monthly')}` : `Valores publicados em ${period(month, 'monthly')}; comparação com ${period(previousMonth, 'monthly')}`}</caption><thead><tr><th>{english ? 'Measure' : 'Medida'}</th><th>{english ? 'Current' : 'Atual'}</th><th>{english ? 'Same month, year earlier' : 'Mesmo mês, ano anterior'}</th><th>{english ? 'Change' : 'Variação'}</th></tr></thead><tbody>{alignment.data.rows(month).map(row => { const definition = entries.find(item => item.definition.id === row.id)!.definition; const unit = localizedUnit(locale, definition.unit); const changeUnit = row.id === 'retail-volume' ? (english ? 'index points' : 'pontos de índice') : (english ? 'pp' : 'p.p.'); return <tr key={row.id}><th><a href={`#indicator/${row.id}`}>{localizedIndicator(locale, row.id, definition.name, 'name')}</a><small>{unit}</small></th><td>{number(row.current, 2)}</td><td>{number(row.previous, 2)}</td><td>{row.change === null ? '—' : `${row.change > 0 ? '+' : ''}${number(row.change, 2)} ${changeUnit}`}</td></tr> })}</tbody></table></div>
        <p className="solvency-cross-note">{english ? 'A higher retail index is not proof of household solvency. Percentage-point changes use each measure’s own denominator; the retail change uses index points. Monthly series do not replace annual median income or quarterly GDP, available below.' : 'Varejo mais alto não comprova solvência das famílias. As mudanças em pontos percentuais usam o denominador próprio de cada medida; a do varejo usa pontos de índice. Séries mensais não substituem a renda mediana anual nem o PIB trimestral, disponíveis abaixo.'}</p>
      </>}
    </section>
    <section className="household-section" aria-labelledby="solvency-series-title"><div className="section-title"><span>{english ? 'PUBLISHED SERIES' : 'SÉRIES PUBLICADAS'}</span><h2 id="solvency-series-title">{english ? 'What supports spending?' : 'O que está sustentando o gasto?'}</h2><p>{english ? 'Select a series to view its Brazilian history, definition and source.' : 'Escolha uma série para abrir o histórico brasileiro com a definição e a fonte correspondentes.'}</p></div><div className="panel module-picker"><span className="field-label">{english ? 'Indicator' : 'Indicador'}</span><div>{entries.map(item => <button key={item.definition.id} className={`country-chip ${item.definition.id === entry?.definition.id ? 'selected' : ''}`} aria-pressed={item.definition.id === entry?.definition.id} onClick={() => setSelectedId(item.definition.id)}>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</button>)}</div></div>{entry && <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={2005} to={2026} version={manifest.generatedAt} dark={dark}/>}</section>
  </>
}
