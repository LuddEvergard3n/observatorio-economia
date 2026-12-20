import { BookOpen } from 'lucide-react'
import { glossary } from '@/content/glossary'

/** Explain the economic concepts needed to read the dashboard without conflating measures. */
export function GlossaryPage() {
  return <>
    <div className="page-intro"><div><div className="eyebrow">LEITURA DOS DADOS</div><h1>Glossário econômico</h1><p>Definições curtas para distinguir circulação de dinheiro, renda, crédito, dívida e produção.</p></div><BookOpen size={22}/></div>
    <section className="panel prose-content"><h2>Como usar</h2><p>Um número só é comparável quando sua definição, unidade, período e fonte são compatíveis. O movimento de lojas, as entradas de uma conta ou o crescimento nominal não bastam para medir a saúde econômica.</p><p>As ressalvas abaixo fazem parte da leitura do Cairu: ausência de dado não significa zero e uma associação no tempo não prova causalidade.</p></section>
    <section className="glossary-grid" aria-label="Termos do glossário">{glossary.map(entry => <article className="panel prose-content" key={entry.term}><h2>{entry.term}</h2><p>{entry.definition}</p><p><strong>Cuidado:</strong> {entry.caution}</p></article>)}</section>
  </>
}
