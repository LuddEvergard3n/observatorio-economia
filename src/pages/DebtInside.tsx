import { Info, Landmark } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { DebtProfilePanel } from '@/components/DebtProfilePanel'
import { localizedIndicator, localizedUnit, useTranslation } from '@/lib/i18n'
import { number } from '@/lib/format'
import type { Manifest } from '@/lib/types'
import { validateGrossFinancing, type GrossFinancing } from '@/lib/debtFinancing'

const ids = ['debt-gross', 'debt-net', 'federal-debt', 'interest-fiscal', 'primary', 'nominal-fiscal', 'international-reserves']

/** Present the published debt concepts together while keeping their definitions distinct. */
export function DebtInsidePage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [selectedId, setSelectedId] = useState(entries[0]?.definition.id ?? '')
  const entry = entries.find(item => item.definition.id === selectedId) ?? entries[0]
  const cards = entries.filter(item => ['debt-gross', 'debt-net', 'interest-fiscal', 'primary'].includes(item.definition.id))
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  const [financing, setFinancing] = useState<GrossFinancing | null>(null)
  const [financingError, setFinancingError] = useState('')
  useEffect(() => {
    let active = true
    fetch(`${import.meta.env.BASE_URL}data/debt-gross-financing-imf-2026.json`).then(async response => {
      if (!response.ok) throw new Error('A série de financiamento está indisponível.')
      return validateGrossFinancing(await response.json() as GrossFinancing)
    }).then(value => { if (active) setFinancing(value) }).catch(reason => { if (active) setFinancingError(String(reason.message)) })
    return () => { active = false }
  }, [])
  return <>
    <div className="page-intro"><div><h1>{english ? 'Inside public debt' : 'Dívida pública por dentro'}</h1><p>{english ? 'Debt stock, interest, fiscal balance and financing answer different questions. The panel keeps them separate so a debt-to-GDP ratio is not treated as an automatic diagnosis.' : 'Estoque, juros, resultado fiscal e financiamento respondem a perguntas diferentes. O painel mantém os conceitos separados para não transformar uma porcentagem do PIB em diagnóstico automático.'}</p></div><Landmark size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'Gross general government debt, federal debt and net debt are different measures.' : 'DBGG, DPF e dívida líquida não são a mesma medida.'}</strong> {english ? 'Gross debt follows the central bank’s general-government concept; federal debt is the stock held by the market; net debt subtracts financial assets within the public-sector boundary.' : 'A dívida bruta do governo geral segue o conceito do Banco Central; a DPF é o estoque federal em poder do mercado; a dívida líquida desconta ativos financeiros dentro da abrangência do setor público.'}</p></div>
    <section className="debt-summary" aria-label={english ? 'Fiscal summary' : 'Resumo fiscal'}><div className="debt-summary-grid">{cards.map(item => <article className="panel" key={item.definition.id}><span>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</span><strong>{number(item.summaries.BRA?.value, item.definition.id === 'interest-fiscal' ? 2 : 1)}</strong><small>{localizedUnit(locale, item.definition.unit)} · {item.summaries.BRA?.last ?? (english ? 'no data' : 'sem dado')}</small></article>)}</div></section>
    <section className="panel prose-content"><h2>{english ? 'How to read public debt' : 'Como ler a dívida'}</h2><p>{english ? 'The stock is the recorded amount; the primary balance compares revenue and spending before interest; the overall balance includes interest. Refinancing needs also depend on maturities and market conditions.' : 'O estoque mostra quanto está registrado; o resultado primário mostra a diferença entre receitas e despesas antes dos juros; o resultado nominal inclui os juros; e a necessidade de refinanciamento depende do calendário de vencimentos e das condições de mercado.'}</p><p>{english ? 'The detailed Treasury snapshot below is pinned to October 2026. Other charts can have later reference dates, so their values must not be subtracted from this snapshot.' : 'O retrato detalhado do Tesouro abaixo está fixado em outubro de 2026. As outras séries podem ter datas de referência posteriores; seus valores não devem ser subtraídos dos deste retrato.'}</p></section>
    <DebtProfilePanel/>
    <section className="panel prose-content" aria-labelledby="gross-financing-title"><h2 id="gross-financing-title">{english ? 'Gross financing needs' : 'Necessidade bruta de financiamento'}</h2><p>{english ? 'The IMF estimates the general government’s annual gross financing needs as a share of GDP. Its 2025 value is reported as actual; 2026 onward are projections from the July 2026 baseline, not observed outcomes. This perimeter and definition differ from the Treasury’s federal debt maturities above.' : 'O FMI estima a necessidade bruta anual de financiamento do governo geral como parcela do PIB. O valor de 2025 é apresentado como realizado; de 2026 em diante são projeções do cenário de julho de 2026, não resultados observados. A abrangência e a definição diferem dos vencimentos da dívida federal acima.'}</p>
      {financingError ? <p role="alert">{financingError}</p> : !financing ? <p role="status">{english ? 'Loading IMF estimates…' : 'Carregando estimativas do FMI…'}</p> : <><div className="table-scroll"><table className="data-table"><caption>{english ? 'Gross financing needs · general government · % of GDP' : 'Necessidade bruta de financiamento · governo geral · % do PIB'}</caption><thead><tr><th>{english ? 'Year' : 'Ano'}</th><th>{english ? '% of GDP' : '% do PIB'}</th><th>{english ? 'Status' : 'Condição'}</th></tr></thead><tbody>{financing.points.map(point => <tr key={point.year}><th>{point.year}</th><td>{number(point.percent,1)}%</td><td>{point.status === 'actual' ? (english ? 'Actual' : 'Realizado') : (english ? 'IMF projection' : 'Projeção do FMI')}</td></tr>)}</tbody></table></div><p className="small-note">{english ? 'Source:' : 'Fonte:'} <a href={financing.sourceUrl} target="_blank" rel="noreferrer">IMF Country Report 26/191, Figure 4</a> · SHA-256 <code>{financing.sourceSha256}</code>. {english ? 'Transcribed from the source table.' : 'Transcrição da tabela original.'}</p></>}
    </section>
    <section className="household-section" aria-labelledby="debt-series-title"><div className="section-title"><span>{english ? 'PUBLISHED SERIES' : 'SÉRIES PUBLICADAS'}</span><h2 id="debt-series-title">{english ? 'Which concept do you want to follow?' : 'Qual conceito você quer acompanhar?'}</h2><p>{english ? 'Open a series to inspect its period, source, status and observations.' : 'Abra uma série para conferir período, fonte, condição e observações completas.'}</p></div><div className="panel module-picker"><span className="field-label">{english ? 'Indicator' : 'Indicador'}</span><div>{entries.map(item => <button key={item.definition.id} className={`country-chip ${item.definition.id === entry?.definition.id ? 'selected' : ''}`} aria-pressed={item.definition.id === entry?.definition.id} onClick={() => setSelectedId(item.definition.id)}>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</button>)}</div></div>{entry && <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={2001} to={2026} version={manifest.generatedAt} dark={dark}/>}</section>
    <section className="panel prose-content debt-pending"><h2>{english ? 'What remains outside this snapshot' : 'O que permanece fora deste retrato'}</h2><p>{english ? 'The IMF gross financing needs series is a general-government estimate and must not be subtracted from the Treasury’s federal debt stock or liquidity reserve. The Treasury holder table covers domestic securities only; it does not identify every creditor of external contracts.' : 'A série de necessidade bruta do FMI é uma estimativa para o governo geral e não deve ser subtraída do estoque federal nem da reserva de liquidez do Tesouro. A tabela de detentores cobre apenas títulos internos; não identifica cada credor dos contratos externos.'}</p></section>
  </>
}
