import { Info, Landmark } from 'lucide-react'
import { useState } from 'react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { localizedIndicator, useTranslation } from '@/lib/i18n'
import { number } from '@/lib/format'
import type { Manifest } from '@/lib/types'

const ids = ['debt-gross', 'debt-net', 'federal-debt', 'interest-fiscal', 'primary', 'nominal-fiscal', 'international-reserves']

/** Present the published debt concepts together while keeping their definitions distinct. */
export function DebtInsidePage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [selectedId, setSelectedId] = useState(entries[0]?.definition.id ?? '')
  const entry = entries.find(item => item.definition.id === selectedId) ?? entries[0]
  const cards = entries.filter(item => ['debt-gross', 'debt-net', 'interest-fiscal', 'primary'].includes(item.definition.id))
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  return <>
    <div className="page-intro"><div><h1>Dívida pública por dentro</h1><p>Estoque, juros, resultado fiscal e financiamento respondem a perguntas diferentes. O painel mantém os conceitos separados para não transformar uma porcentagem do PIB em diagnóstico automático.</p></div><Landmark size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>DBGG, DPF e dívida líquida não são a mesma medida.</strong> A dívida bruta do governo geral segue o conceito do Banco Central; a DPF é o estoque federal em poder do mercado; a dívida líquida desconta ativos financeiros dentro da abrangência do setor público.</p></div>
    <section className="debt-summary" aria-label="Resumo fiscal"><div className="debt-summary-grid">{cards.map(item => <article className="panel" key={item.definition.id}><span>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</span><strong>{number(item.summaries.BRA?.value, item.definition.id === 'interest-fiscal' ? 2 : 1)}</strong><small>{item.definition.unit} · {item.summaries.BRA?.last ?? 'sem dado'}</small></article>)}</div></section>
    <section className="panel prose-content"><h2>Como ler a dívida</h2><p>O estoque mostra quanto está registrado; o resultado primário mostra a diferença entre receitas e despesas antes dos juros; o resultado nominal inclui os juros; e a necessidade de refinanciamento depende do calendário de vencimentos e das condições de mercado.</p><p>Esta edição ainda não publica composição por indexador, prazo médio, vencimentos em 12, 24 e 36 meses, custo das novas emissões ou participação detalhada dos credores. Esses campos permanecem identificados como pendentes até a integração auditada das tabelas do Tesouro.</p></section>
    <section className="household-section" aria-labelledby="debt-series-title"><div className="section-title"><span>SÉRIES PUBLICADAS</span><h2 id="debt-series-title">Qual conceito você quer acompanhar?</h2><p>Abra uma série para conferir período, fonte, condição e observações completas.</p></div><div className="panel module-picker"><span className="field-label">Indicador</span><div>{entries.map(item => <button key={item.definition.id} className={`country-chip ${item.definition.id === entry?.definition.id ? 'selected' : ''}`} aria-pressed={item.definition.id === entry?.definition.id} onClick={() => setSelectedId(item.definition.id)}>{localizedIndicator(locale, item.definition.id, item.definition.name, 'name')}</button>)}</div></div>{entry && <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={2001} to={2026} version={manifest.generatedAt} dark={dark}/>}</section>
    <section className="panel prose-content debt-pending"><h2>O que falta para medir o risco de refinanciamento</h2><ul><li>indexadores: Selic, prefixada, inflação e câmbio;</li><li>prazo médio e perfil de vencimento;</li><li>volume a refinanciar em 12, 24 e 36 meses;</li><li>custo médio das novas emissões;</li><li>participação de bancos, fundos, estrangeiros e previdência;</li><li>necessidade bruta de financiamento e dívida externa.</li></ul><p>O módulo só deve exibir esses campos quando conceito, data de referência e fonte forem compatíveis.</p></section>
  </>
}
