import { Building2, ClipboardCheck, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SeriesPanel } from '@/components/SeriesPanel'
import { number } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'
import { validateWorksIndex, validateWorksState, type WorkRecord, type WorksIndex } from '@/lib/worksInventory'
import type { Manifest } from '@/lib/types'

const ids = ['investment', 'investment-private', 'investment-public']

/** Expose the public-works audit frame without presenting an unintegrated project list as data. */
export function WorksPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale } = useTranslation()
  const english = locale === 'en'
  const entries = ids.flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const brazil = manifest.countries.filter(country => country.id === 'BRA')
  const [inventory, setInventory] = useState<WorksIndex | null>(null)
  const [state, setState] = useState('')
  const [works, setWorks] = useState<WorkRecord[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    fetch(`${import.meta.env.BASE_URL}data/works-index.json`).then(async response => {
      if (!response.ok) throw new Error('Inventário indisponível.')
      return validateWorksIndex(await response.json() as WorksIndex)
    }).then(value => { if (active) { setInventory(value); setState(Object.keys(value.states).sort()[0]) } })
      .catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (!inventory || !state) return
    let active = true
    setWorks([]); setPage(0); setStatus(''); setQuery(''); setError('')
    fetch(`${import.meta.env.BASE_URL}data/works/${state}.json`).then(async response => {
      if (!response.ok) throw new Error('Registros da UF indisponíveis.')
      return validateWorksState(await response.json() as WorkRecord[], state, inventory.states[state], inventory.schemaVersion)
    }).then(value => { if (active) setWorks(value) }).catch(reason => { if (active) setError(String(reason.message)) })
    return () => { active = false }
  }, [inventory, state])
  const statuses = [...new Set(works.map(work => work.status))].sort()
  const filtered = works.filter(work => (!status || work.status === status) &&
    (!query || `${work.id} ${work.name} ${work.agency} ${(work.contracts ?? []).map(contract => `${contract.number} ${contract.supplier ?? ''}`).join(' ')}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))))
  const pages = Math.max(1, Math.ceil(filtered.length / 20))
  const visible = filtered.slice(page * 20, (page + 1) * 20)
  const missing = english ? 'not reported' : 'não informado'
  const money = (value: number | null) => value === null ? missing : `R$ ${number(value,0)}`
  const fields = english
    ? [['Project identity', 'Federal project code, agency and location'], ['Cost', 'Original budget, revisions and paid amount'], ['Schedule', 'Contracted milestone and current forecast'], ['Execution', 'Physical and financial completion'], ['Audit', 'Finding, responsible body and response'], ['Current status', 'Active, delayed, completed, suspended or cancelled']] as const
    : [['Identidade da obra', 'Código federal, órgão responsável e localização'], ['Custo', 'Orçamento original, revisões e valor pago'], ['Prazo', 'Marco contratado e previsão atual'], ['Execução', 'Percentual físico e financeiro'], ['Auditoria', 'Achado, órgão responsável e resposta'], ['Situação atual', 'Em andamento, atrasada, concluída, suspensa ou cancelada']] as const
  return <>
    <div className="page-intro"><div><div className="eyebrow">{english ? 'PUBLIC INVESTMENT' : 'INVESTIMENTO PÚBLICO'}</div><h1>{english ? 'Public works and execution' : 'Obras e execução pública'}</h1><p>{english ? 'A work is not measured by the announcement. Its audit trail needs an identified project, an updated cost, a schedule, physical and financial execution, and a current status.' : 'Uma obra não é medida pelo anúncio. Seu rastro auditável precisa de projeto identificado, custo atualizado, prazo, execução física e financeira e situação atual.'}</p></div><Building2 size={22}/></div>
    <div className="notice"><Info size={17}/><p><strong>{english ? 'The registry records what agencies reported.' : 'O cadastro reproduz o que os órgãos informaram.'}</strong> {english ? 'Status, physical progress and financial records can have different dates. A reported payment does not prove that work was delivered.' : 'Situação, avanço físico e registros financeiros podem ter datas diferentes. Pagamento informado não comprova entrega da obra.'}</p></div>
    <section className="panel prose-content works-inventory" aria-labelledby="works-inventory-title"><h2 id="works-inventory-title">{english ? 'Federal works register' : 'Inventário federal de obras'}</h2>
      {error ? <p role="alert">{error}</p> : !inventory ? <p role="status">{english ? 'Loading register…' : 'Carregando inventário…'}</p> : <>
        <p>{english ? 'Obrasgov register, source update' : 'Cadastro Obrasgov, atualização da fonte'}: {inventory.sourceDate}. {number(inventory.workCount,0)} {english ? 'entries classified as works out of' : 'registros classificados como obra entre'} {number(inventory.sourceProjectCount,0)} {english ? 'registered interventions.' : 'intervenções cadastradas.'} {inventory.schemaVersion === 2 && `${number(inventory.contractCount ?? 0,0)} ${english ? 'contracts linked by project ID.' : 'contratos vinculados por ID de projeto.'}`}</p>
        <div className="works-filters"><label>{english ? 'State' : 'UF'}<select value={state} onChange={event => setState(event.target.value)}>{Object.keys(inventory.states).sort().map(code => <option key={code} value={code}>{code === 'NI' ? (english ? 'State not reported' : 'UF não informada') : code} · {number(inventory.states[code],0)}</option>)}</select></label><label>{english ? 'Recorded status' : 'Situação registrada'}<select value={status} onChange={event => { setStatus(event.target.value); setPage(0) }}><option value="">{english ? 'All' : 'Todas'}</option>{statuses.map(value => <option key={value} value={value}>{value}</option>)}</select></label><label>{english ? 'Name, ID, agency or contract' : 'Nome, ID, órgão ou contrato'}<input value={query} onChange={event => { setQuery(event.target.value); setPage(0) }}/></label></div>
        {works.length === 0 ? <p role="status">{english ? 'Loading state records…' : 'Carregando registros da UF…'}</p> : <><p>{number(filtered.length,0)} {english ? 'matching records in' : 'registros encontrados em'} {state}. {english ? 'Scroll the table horizontally to see all fields.' : 'Deslize a tabela horizontalmente para ver todos os campos.'}</p><div className="table-scroll"><table className="data-table"><thead><tr><th>ID</th><th>{english ? 'Work / agency' : 'Obra / órgão'}</th><th>{english ? 'Status / scheduled end' : 'Situação / fim previsto'}</th><th>{english ? 'Planned investment' : 'Investimento previsto'}</th><th>{english ? 'Physical' : 'Físico'}</th><th>{english ? 'Commitments / paid' : 'Empenhos / pago'}</th><th>{english ? 'Contracts / audit' : 'Contratos / auditoria'}</th></tr></thead><tbody>{visible.map(work => <tr key={work.id}><th>{work.id}</th><td>{work.name || missing}<small>{work.agency || missing}</small></td><td>{work.status || missing}<small>{work.plannedEnd ?? missing}</small></td><td>{money(work.plannedInvestment)}</td><td>{work.physicalRecords === 1 && work.physicalPercent !== null ? `${number(work.physicalPercent,1)}%` : work.physicalRecords > 1 ? `${work.physicalRecords} ${english ? 'records; no combined %' : 'registros; sem % conjunto'}` : missing}</td><td>{work.commitmentRecords} {english ? 'records' : 'registros'}<small>{money(work.paid)}</small></td><td>{work.contracts?.length ? <details><summary>{work.contracts.length} {english ? 'linked contracts' : 'contratos vinculados'}</summary>{work.contracts.map(contract => <p key={contract.id}><strong>{contract.number || contract.id}</strong> · {contract.supplier || missing} · {money(contract.globalValue)} · {contract.signed || missing} {contract.transparencyUrl && <a href={contract.transparencyUrl} target="_blank" rel="noreferrer">{english ? 'Contract source' : 'Fonte do contrato'}</a>}</p>)}</details> : (english ? 'No linked contract' : 'Sem contrato vinculado')}<small>{english ? 'Audit not reconciled' : 'Auditoria não conciliada'}</small></td></tr>)}</tbody></table></div><div className="works-pagination"><button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{english ? 'Previous' : 'Anterior'}</button><span>{page + 1} / {pages}</span><button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{english ? 'Next' : 'Próxima'}</button></div></>}
        <p className="small-note">{english ? 'Source:' : 'Fonte:'} <a href={inventory.sourceUrl} target="_blank" rel="noreferrer">Obrasgov · API pública</a>. {english ? 'Planned investment is not the final cost. Paid amounts sum only payment fields present in registered commitments; missing values remain missing. Physical percentages from multiple execution records are not combined.' : 'Investimento previsto não é custo final. O valor pago soma apenas campos de pagamento presentes nos empenhos registrados; ausência continua ausente. Percentuais de múltiplos registros físicos não são combinados.'} {inventory.invalidPhysicalRecords} {english ? 'physical percentages outside 0–100 were omitted.' : 'percentuais físicos fora de 0–100 foram omitidos.'} {inventory.schemaVersion === 2 && `${inventory.invalidContractValues} ${english ? 'negative contract values were omitted while their contracts remain listed.' : 'valores contratuais negativos foram omitidos, mas os contratos permanecem listados.'}`}</p>
      </>}
    </section>
    <section className="panel works-schema" aria-labelledby="works-schema-title"><div className="panel-heading"><div><div className="eyebrow">{english ? 'AUDIT SCHEMA' : 'ESQUEMA DE AUDITORIA'}</div><h2 id="works-schema-title">{english ? 'Minimum record for each work' : 'Registro mínimo de cada obra'}</h2><p>{english ? 'The register shows each available field and marks what cannot yet be linked to the project ID.' : 'O cadastro mostra cada campo disponível e assinala o que ainda não pode ser vinculado ao ID do projeto.'}</p></div><ClipboardCheck size={20}/></div><div className="works-schema-grid">{fields.map(([name, detail]) => <article key={name}><strong>{name}</strong><span>{detail}</span></article>)}</div></section>
    <section className="household-section" aria-labelledby="works-series-title"><div className="section-title"><span>{english ? 'MACRO CONTEXT' : 'CONTEXTO MACRO'}</span><h2 id="works-series-title">{english ? 'What the existing series can show' : 'O que as séries existentes conseguem mostrar'}</h2><p>{english ? 'These series contextualize investment, but do not identify which project was delivered.' : 'Essas séries contextualizam o investimento, mas não identificam qual obra foi entregue.'}</p></div>{entries.map(entry => <SeriesPanel key={entry.definition.id} entry={entry} countries={brazil} from={1990} to={2026} version={manifest.generatedAt} dark={dark}/>)}</section>
    <section className="panel prose-content works-pending"><h2>{english ? 'Limits of the register' : 'Limites do cadastro'}</h2><p>{english ? 'The inventory reflects Obrasgov records, not all public works in Brazil. Contracts are linked by the official project ID; their global values are not added because a contract can cover more than one intervention. CGU and TCU audit records are not linked by this API, so “audit not reconciled” does not mean that the project was not audited.' : 'O inventário reflete os registros do Obrasgov, não todas as obras públicas do Brasil. Os contratos são vinculados pelo ID oficial do projeto; seus valores globais não são somados porque um contrato pode abranger mais de uma intervenção. Os registros de auditoria da CGU e do TCU não são vinculados por esta API; “auditoria não conciliada” não significa que a obra não foi auditada.'}</p><p>{english ? 'Official audit sources:' : 'Fontes oficiais de fiscalização:'} <a href="https://www.gov.br/cgu/pt-br/acesso-a-informacao/dados-abertos/arquivos/auditorias/dados-abertos" target="_blank" rel="noreferrer">CGU · {english ? 'open audit data' : 'auditorias abertas'}</a> · <a href="https://portal.tcu.gov.br/publicacoes-institucionais/relatorio-de-fiscalizacao/fiscobras" target="_blank" rel="noreferrer">TCU · Fiscobras</a>.</p></section>
  </>
}
