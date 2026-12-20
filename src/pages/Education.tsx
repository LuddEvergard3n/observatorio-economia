import { BookOpen, Info } from 'lucide-react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { localizedIndicator, useTranslation } from '@/lib/i18n'
import type { Manifest } from '@/lib/types'

const ids = ['schooling-mean', 'schooling-expected']

/** Frame education as a chain of outcomes instead of treating years of school as learning itself. */
export function EducationPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  const coverage = english
    ? [['Learning', 'Not published in this module', 'pending'], ['Completion', 'Not published in this module', 'pending'], ['Dropout', 'Not published in this module', 'pending'], ['Spending per student', 'Not published in this module', 'pending'], ['Economic return', 'Not published in this module', 'pending'], ['Years of schooling', 'Published', 'ready']] as const
    : [['Aprendizagem', 'Não publicada neste módulo', 'pending'], ['Conclusão', 'Não publicada neste módulo', 'pending'], ['Abandono', 'Não publicado neste módulo', 'pending'], ['Gasto por aluno', 'Não publicado neste módulo', 'pending'], ['Retorno econômico', 'Não publicado neste módulo', 'pending'], ['Anos de estudo', 'Publicado', 'ready']] as const
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'EDUCATION AND HUMAN CAPITAL' : 'EDUCAÇÃO E CAPITAL HUMANO'}</div><h1>{english ? 'Education that measures learning' : 'Educação que mede aprendizagem'}</h1><p>{english ? 'School attendance is an input. Learning, completion and the economic return of skills are different outcomes and must not be collapsed into one score.' : 'Frequência escolar é um insumo. Aprendizagem, conclusão e retorno econômico das habilidades são resultados diferentes e não devem ser reduzidos a uma única nota.'}</p></div><BookOpen size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'Years of schooling are not a learning test.' : 'Anos de estudo não são um teste de aprendizagem.'}</strong> {english ? 'The published series measure duration of education; they do not establish whether students learned the expected content.' : 'As séries publicadas medem duração da escolaridade; elas não demonstram se os estudantes aprenderam o conteúdo esperado.'}</p></div>
    <section className="panel education-coverage" aria-labelledby="education-coverage-title"><div className="panel-heading"><div><div className="eyebrow">{english ? 'MEASUREMENT CHAIN' : 'CADEIA DE MEDIÇÃO'}</div><h2 id="education-coverage-title">{english ? 'What the module can and cannot answer' : 'O que o módulo consegue responder'}</h2><p>{english ? 'A pending cell means that a compatible, auditable series has not been integrated yet.' : 'Uma célula pendente significa que uma série compatível e auditável ainda não foi integrada.'}</p></div><BookOpen size={20}/></div><div className="education-coverage-grid">{coverage.map(([label, status, state]) => <article className={state} key={label}><span>{label}</span><strong>{status}</strong></article>)}</div></section>
    <section className="household-section" aria-labelledby="education-series-title"><div className="section-title"><span>{english ? 'PUBLISHED SERIES' : 'SÉRIES PUBLICADAS'}</span><h2 id="education-series-title">{english ? 'Duration of education in the country' : 'Duração da escolaridade no país'}</h2><p>{english ? 'Open each series to inspect its period, source, definition and limitations.' : 'Abra cada série para conferir período, fonte, definição e limitações.'}</p></div>{entries.map(entry => <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={1990} to={2026} version={manifest.generatedAt} dark={dark}/>)}</section>
    <section className="panel prose-content education-method"><h2>{english ? 'Next measurement step' : 'Próximo passo de medição'}</h2><p>{english ? 'A complete education module needs comparable assessments of learning, completion and dropout by stage, plus spending per student and a transparent estimate of the earnings or productivity return. These series should enter only with a defined population, reference period and source.' : 'Um módulo educacional completo precisa de avaliações comparáveis de aprendizagem, conclusão e abandono por etapa, além de gasto por aluno e uma estimativa transparente do retorno em renda ou produtividade. Essas séries só devem entrar com população, período de referência e fonte definidos.'}</p></section>
  </>
}
