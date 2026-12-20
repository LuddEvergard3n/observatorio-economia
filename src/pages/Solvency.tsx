import { Info, WalletCards } from 'lucide-react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { localizedIndicator, useTranslation } from '@/lib/i18n'
import type { Manifest } from '@/lib/types'
import { useState } from 'react'

const ids = ['gdp-quarter-sa', 'retail-volume', 'household-income-median', 'household-debt', 'income-commitment', 'credit-default-households', 'credit-rate']

/** Explain why visible consumption must be read together with income, credit and debt service. */
export function SolvencyPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [selectedId, setSelectedId] = useState(entries[0]?.definition.id ?? '')
  const entry = entries.find(item => item.definition.id === selectedId) ?? entries[0]
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  return <>
    <div className="page-intro"><div><h1>Consumo não é solvência</h1><p>Comércio movimentado mostra gasto no presente. Para saber se a economia é sustentável, é preciso observar renda, crédito, juros, inadimplência e produção.</p></div><WalletCards size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>Uma loja cheia não é um balanço patrimonial.</strong> O consumo pode ser sustentado por renda, poupança, transferência, crédito ou dívida rolada. Esses mecanismos têm efeitos diferentes quando os juros sobem ou o crédito seca.</p></div>
    <section className="panel prose-content"><h2>Como ler o painel</h2><p>Endividamento é o estoque da dívida em relação à renda de referência. Comprometimento é a parcela da renda mensal destinada ao serviço da dívida. Inadimplência mede atrasos, enquanto varejo mede vendas. Nenhuma dessas séries substitui as outras.</p><p>O conjunto descreve vulnerabilidade e não produz uma previsão automática de quebra. A interpretação precisa considerar cobertura, defasagem, revisões e o período de cada série.</p></section>
    <section className="household-section" aria-labelledby="solvency-series-title"><div className="section-title"><span>SÉRIES PUBLICADAS</span><h2 id="solvency-series-title">O que está sustentando o gasto?</h2><p>Escolha uma série para abrir o histórico brasileiro com a definição e a fonte correspondentes.</p></div><div className="panel module-picker"><span className="field-label">Indicador</span><div>{entries.map(item => <button key={item.definition.id} className={`country-chip ${item.definition.id === entry?.definition.id ? 'selected' : ''}`} aria-pressed={item.definition.id === entry?.definition.id} onClick={() => setSelectedId(item.definition.id)}>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</button>)}</div></div>{entry && <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={2005} to={2026} version={manifest.generatedAt} dark={dark}/>}</section>
  </>
}
