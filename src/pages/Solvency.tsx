import { Info, WalletCards } from 'lucide-react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { localizedIndicator, useTranslation } from '@/lib/i18n'
import type { Manifest } from '@/lib/types'
import { useState } from 'react'

const ids = ['gdp-quarter-sa', 'retail-volume', 'household-income-median', 'household-debt', 'income-commitment', 'credit-default-households', 'credit-rate']

/** Explain why visible consumption must be read together with income, credit and debt service. */
export function SolvencyPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [selectedId, setSelectedId] = useState(entries[0]?.definition.id ?? '')
  const entry = entries.find(item => item.definition.id === selectedId) ?? entries[0]
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  return <>
    <div className="page-intro"><div><h1>{english ? 'Consumption is not solvency' : 'Consumo não é solvência'}</h1><p>{english ? 'Busy shops show current spending. To assess sustainability, examine income, credit, interest, defaults and production.' : 'Comércio movimentado mostra gasto no presente. Para saber se a economia é sustentável, é preciso observar renda, crédito, juros, inadimplência e produção.'}</p></div><WalletCards size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'A full shop is not a balance sheet.' : 'Uma loja cheia não é um balanço patrimonial.'}</strong> {english ? 'Spending may be funded by income, savings, transfers, credit or rolled-over debt. These behave differently when rates rise or credit tightens.' : 'O consumo pode ser sustentado por renda, poupança, transferência, crédito ou dívida rolada. Esses mecanismos têm efeitos diferentes quando os juros sobem ou o crédito seca.'}</p></div>
    <section className="panel prose-content"><h2>{english ? 'How to read this panel' : 'Como ler o painel'}</h2><p>{english ? 'Indebtedness is debt stock relative to reference income. Debt service burden is the share of monthly income used for payments. Defaults measure arrears; retail measures sales. These series are not interchangeable.' : 'Endividamento é o estoque da dívida em relação à renda de referência. Comprometimento é a parcela da renda mensal destinada ao serviço da dívida. Inadimplência mede atrasos, enquanto varejo mede vendas. Nenhuma dessas séries substitui as outras.'}</p><p>{english ? 'Together they describe vulnerability, not an automatic collapse forecast. Interpretation must account for coverage, lag, revisions and each series’ period.' : 'O conjunto descreve vulnerabilidade e não produz uma previsão automática de quebra. A interpretação precisa considerar cobertura, defasagem, revisões e o período de cada série.'}</p></section>
    <section className="household-section" aria-labelledby="solvency-series-title"><div className="section-title"><span>{english ? 'PUBLISHED SERIES' : 'SÉRIES PUBLICADAS'}</span><h2 id="solvency-series-title">{english ? 'What supports spending?' : 'O que está sustentando o gasto?'}</h2><p>{english ? 'Select a series to view its Brazilian history, definition and source.' : 'Escolha uma série para abrir o histórico brasileiro com a definição e a fonte correspondentes.'}</p></div><div className="panel module-picker"><span className="field-label">{english ? 'Indicator' : 'Indicador'}</span><div>{entries.map(item => <button key={item.definition.id} className={`country-chip ${item.definition.id === entry?.definition.id ? 'selected' : ''}`} aria-pressed={item.definition.id === entry?.definition.id} onClick={() => setSelectedId(item.definition.id)}>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</button>)}</div></div>{entry && <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={2005} to={2026} version={manifest.generatedAt} dark={dark}/>}</section>
  </>
}
