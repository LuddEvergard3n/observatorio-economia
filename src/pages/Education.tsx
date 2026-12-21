import { BookOpen, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { getEducationOutcomes } from '@/lib/data'
import { number } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'
import type { EducationOutcomes } from '@/lib/educationOutcomes'
import type { Manifest } from '@/lib/types'

const ids = ['schooling-mean', 'schooling-expected']

/** Frame education as a chain of outcomes instead of treating years of school as learning itself. */
export function EducationPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  const [outcomes, setOutcomes] = useState<EducationOutcomes | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getEducationOutcomes().then(value => { if (active) setOutcomes(value) }).catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [])
  const stageNames = english ? ['Early primary', 'Late primary', 'Upper secondary'] : ['Anos iniciais', 'Anos finais', 'Ensino médio']
  const coverage = english
    ? [['Learning', 'Saeb mathematics and Portuguese', 'ready'], ['Completion', 'Upper secondary completion rate', 'ready'], ['Dropout', 'Not published in this module', 'pending'], ['Spending per student', 'Not published in this module', 'pending'], ['Economic return', 'Not published in this module', 'pending'], ['Years of schooling', 'Published', 'ready']] as const
    : [['Aprendizagem', 'Saeb matemática e português', 'ready'], ['Conclusão', 'Taxa de conclusão do ensino médio', 'ready'], ['Abandono', 'Não publicado neste módulo', 'pending'], ['Gasto por aluno', 'Não publicado neste módulo', 'pending'], ['Retorno econômico', 'Não publicado neste módulo', 'pending'], ['Anos de estudo', 'Publicado', 'ready']] as const
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'EDUCATION AND HUMAN CAPITAL' : 'EDUCAÇÃO E CAPITAL HUMANO'}</div><h1>{english ? 'Education that measures learning' : 'Educação que mede aprendizagem'}</h1><p>{english ? 'School attendance is an input. Learning, completion and the economic return of skills are different outcomes and must not be collapsed into one score.' : 'Frequência escolar é um insumo. Aprendizagem, conclusão e retorno econômico das habilidades são resultados diferentes e não devem ser reduzidos a uma única nota.'}</p></div><BookOpen size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'Years of schooling are not a learning test.' : 'Anos de estudo não são um teste de aprendizagem.'}</strong> {english ? 'The published series measure duration of education; they do not establish whether students learned the expected content.' : 'As séries publicadas medem duração da escolaridade; elas não demonstram se os estudantes aprenderam o conteúdo esperado.'}</p></div>
    <section className="panel education-coverage" aria-labelledby="education-coverage-title"><div className="panel-heading"><div><div className="eyebrow">{english ? 'MEASUREMENT CHAIN' : 'CADEIA DE MEDIÇÃO'}</div><h2 id="education-coverage-title">{english ? 'What the module can and cannot answer' : 'O que o módulo consegue responder'}</h2><p>{english ? 'A pending cell means that a compatible, auditable series has not been integrated yet.' : 'Uma célula pendente significa que uma série compatível e auditável ainda não foi integrada.'}</p></div><BookOpen size={20}/></div><div className="education-coverage-grid">{coverage.map(([label, status, state]) => <article className={state} key={label}><span>{label}</span><strong>{status}</strong></article>)}</div></section>
    <section className="panel prose-content education-outcomes" aria-labelledby="education-outcomes-title"><h2 id="education-outcomes-title">{english ? 'Learning and completion' : 'Aprendizagem e conclusão'}</h2>
      {error ? <p role="alert">{error}</p> : !outcomes ? <p role="status">{english ? 'Loading source data…' : 'Carregando dados das fontes…'}</p> : <>
        <p>{english ? 'Saeb scores measure tested performance; they are not a percentage of students who learned. Completion is a separate UIS measure for the relevant age group, with a different latest year.' : 'As notas Saeb medem desempenho nas provas; não são a porcentagem de estudantes que aprenderam. A conclusão é uma medida separada da UIS para a faixa etária de referência, com último ano diferente.'}</p>
        <div className="table-scroll"><table className="data-table"><caption>{english ? 'National Saeb results, all school networks · 2025' : 'Resultados nacionais do Saeb, todas as redes · 2025'}</caption><thead><tr><th>{english ? 'Stage' : 'Etapa'}</th><th>{english ? 'Mathematics' : 'Matemática'}</th><th>{english ? 'Portuguese' : 'Português'}</th><th>Ideb</th></tr></thead><tbody>{outcomes.stages.map((stage, index) => { const latest = stage.points.at(-1)!; return <tr key={stage.id}><th>{stageNames[index]}</th><td>{number(latest.mathematics,1)}</td><td>{number(latest.portuguese,1)}</td><td>{number(latest.ideb,1)}</td></tr> })}</tbody></table></div>
        <p><strong>{english ? 'Upper secondary completion, 2023:' : 'Conclusão do ensino médio, 2023:'}</strong> {number(outcomes.upperSecondaryCompletion.at(-1)!.percent,1)}%.</p>
        <details><summary>{english ? 'View historical observations' : 'Ver observações históricas'}</summary><div className="table-scroll"><table className="data-table"><thead><tr><th>{english ? 'Year' : 'Ano'}</th><th>{english ? 'Stage' : 'Etapa'}</th><th>{english ? 'Mathematics' : 'Matemática'}</th><th>{english ? 'Portuguese' : 'Português'}</th><th>Ideb</th></tr></thead><tbody>{outcomes.stages.flatMap((stage, index) => stage.points.map(point => <tr key={`${stage.id}-${point.year}`}><td>{point.year}</td><th>{stageNames[index]}</th><td>{number(point.mathematics,1)}</td><td>{number(point.portuguese,1)}</td><td>{number(point.ideb,1)}</td></tr>))}</tbody></table></div><div className="table-scroll"><table className="data-table"><caption>{english ? 'Upper secondary completion · %' : 'Conclusão do ensino médio · %'}</caption><thead><tr><th>{english ? 'Year' : 'Ano'}</th><th>%</th></tr></thead><tbody>{outcomes.upperSecondaryCompletion.map(point => <tr key={point.year}><th>{point.year}</th><td>{number(point.percent,1)}%</td></tr>)}</tbody></table></div></details>
        <p className="small-note">{english ? 'Sources:' : 'Fontes:'} <a href={outcomes.inepUrl} target="_blank" rel="noreferrer">Inep · Ideb/Saeb 2025</a> · <a href={outcomes.unescoUrl} target="_blank" rel="noreferrer">UNESCO UIS · ODS 4</a>.</p><details className="education-hashes"><summary>{english ? 'Source file hashes' : 'Hashes dos arquivos originais'}</summary><p>SHA-256 Inep: <code>{outcomes.inepSha256}</code><br/>SHA-256 UNESCO UIS: <code>{outcomes.unescoSha256}</code></p></details>
      </>}
    </section>
    <section className="household-section" aria-labelledby="education-series-title"><div className="section-title"><span>{english ? 'PUBLISHED SERIES' : 'SÉRIES PUBLICADAS'}</span><h2 id="education-series-title">{english ? 'Duration of education in the country' : 'Duração da escolaridade no país'}</h2><p>{english ? 'Open each series to inspect its period, source, definition and limitations.' : 'Abra cada série para conferir período, fonte, definição e limitações.'}</p></div>{entries.map(entry => <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={1990} to={2026} version={manifest.generatedAt} dark={dark}/>)}</section>
    <section className="panel prose-content education-method"><h2>{english ? 'Remaining measurement gaps' : 'Lacunas de medição restantes'}</h2><p>{english ? 'Saeb and completion cover different populations and years. Dropout, spending per student and economic return still require separately defined, auditable series.' : 'Saeb e conclusão cobrem populações e anos diferentes. Abandono, gasto por aluno e retorno econômico ainda exigem séries próprias, com definição e fonte auditáveis.'}</p></section>
  </>
}
