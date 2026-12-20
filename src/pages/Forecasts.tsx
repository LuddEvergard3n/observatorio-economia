import { ExternalLink, History, Scale, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { forecastError, forecastRecords, institutionalForecasts, summarizeInstitutionalForecasts, type ForecastStatus } from '@/content/forecasts'
import { number } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'

const statusLabels: Record<ForecastStatus, string> = {
  'direction-consistent':'Direção compatível', missed:'Não se confirmou', mixed:'Resultado misto', pending:'Pendente',
}

/** Compare frozen public forecasts with later releases without assigning a reputation score. */
export function ForecastsPage() {
  const { t } = useTranslation()
  const summary = summarizeInstitutionalForecasts(institutionalForecasts)
  const caseSummary = forecastRecords.reduce((counts, record) => ({ ...counts, [record.status]: counts[record.status] + 1 }), { 'direction-consistent': 0, missed: 0, mixed: 0, pending: 0 } as Record<ForecastStatus, number>)
  return <>
    <div className="page-intro"><div><div className="eyebrow">{t('forecasts.eyebrow')}</div><h1>{t('forecasts.title')}</h1><p>{t('forecasts.description')}</p></div></div>
    <div className="notice"><Scale size={18}/><p>{t('forecasts.caution')}</p></div>
    <section className="forecast-method panel" aria-labelledby="forecast-method-title">
      <div className="panel-heading"><div><div className="eyebrow">REGRA DE AUDITORIA</div><h2 id="forecast-method-title">A previsão fica congelada antes de conhecermos o resultado</h2></div><Target size={21}/></div>
      <ol><li>Guardar texto, data, horizonte e fonte original ou qualidade da cópia.</li><li>Comparar conceitos iguais e usar o resultado oficial revisado.</li><li>Calcular erro apenas quando houver número; afirmação vaga não recebe precisão inventada.</li><li>Manter previsões futuras como pendentes, sem antecipar acerto ou erro.</li></ol>
    </section>
    <section className="panel forecast-scorecard" aria-labelledby="forecast-scorecard-title">
      <div className="panel-heading"><div><div className="eyebrow">COORTE COMPARÁVEL</div><h2 id="forecast-scorecard-title">Quem chegou mais perto do PIB de 2025?</h2><p>Mesma variável, mesmo país e mesmo resultado observado: crescimento real de 2,3%, divulgado pelo IBGE. O erro é resultado menos previsão.</p></div><History size={21}/></div>
      <div className="forecast-score-summary"><div><span>Instituições</span><strong>{summary.count}</strong><small>uma observação por instituição</small></div><div><span>Mediana das previsões</span><strong>{number(summary.medianForecast, 2)}%</strong><small>2,3% realizado</small></div><div><span>Erro absoluto médio</span><strong>{number(summary.meanAbsoluteError, 2)} p.p.</strong><small>descritivo; n = {summary.count}</small></div></div>
      <div className="forecast-comparison-wrap"><table className="forecast-comparison"><thead><tr><th>Publicação</th><th>Instituição</th><th>Previsão</th><th>Realizado</th><th>Erro</th><th>Revisões preservadas</th></tr></thead><tbody>{institutionalForecasts.map(record => {
        const error = forecastError(record)
        return <tr key={record.id}><td data-label="Publicação">{record.issuedLabel}</td><th data-label="Instituição"><a href={record.sourceUrl} target="_blank" rel="noreferrer">{record.institution} <ExternalLink size={11}/></a><small>{record.note}</small></th><td data-label="Previsão">{number(record.forecast, 2)}%</td><td data-label="Realizado">{number(record.observed, 1)}%</td><td data-label="Erro" className={Math.abs(error) <= .1 ? 'close' : ''}>{error > 0 ? '+' : ''}{number(error, 2)} p.p.</td><td data-label="Revisões">{record.revisions.map(revision => `${revision.issued}: ${number(revision.value, 2)}%`).join(' · ')}</td></tr>
      })}</tbody></table></div>
      <div className="forecast-score-note"><p><strong>Leitura correta.</strong> Com apenas um alvo, o erro médio de cada instituição seria apenas o erro desta linha — não um histórico de precisão. Nenhuma das previsões centrais desta coorte indicou recessão. Revisões posteriores ficam visíveis, mas não substituem a previsão congelada.</p><a className="text-link" href={institutionalForecasts[0].resultUrl} target="_blank" rel="noreferrer">{institutionalForecasts[0].resultLabel} <ExternalLink size={12}/></a></div>
    </section>
    <section className="panel forecast-coverage" aria-labelledby="forecast-coverage-title"><div className="panel-heading"><div><div className="eyebrow">COBERTURA DO ARQUIVO</div><h2 id="forecast-coverage-title">Estado dos estudos de caso</h2><p>Casos encerrados permanecem separados dos casos cujo resultado ainda não foi divulgado.</p></div><History size={21}/></div><div className="forecast-coverage-grid"><div><span>Direção compatível</span><strong>{caseSummary['direction-consistent']}</strong></div><div><span>Não se confirmou</span><strong>{caseSummary.missed}</strong></div><div><span>Resultado misto</span><strong>{caseSummary.mixed}</strong></div><div><span>Pendente</span><strong>{caseSummary.pending}</strong></div></div></section>
    <div className="section-title forecast-cases-title"><span>ESTUDOS DE CASO</span><h2>Previsões numéricas, alertas e riscos condicionais</h2></div>
    <div className="forecast-list">{forecastRecords.map(record => <article className={`panel forecast-card status-${record.status}`} key={record.id}>
      <header><div><span>{record.issuedLabel} · alvo {record.target}</span><h2>{record.forecaster}</h2></div><Badge variant="outline">{statusLabels[record.status]}</Badge></header>
      <blockquote>{record.statement}</blockquote>
      <p className="forecast-evidence"><strong>Qualidade da evidência.</strong> {record.evidence}</p>
      <div className="forecast-table-wrap"><table><thead><tr><th>Indicador</th><th>Previsão</th><th>Resultado observado</th><th>Diferença</th></tr></thead><tbody>{record.metrics.map(metric => <tr key={metric.indicator}><th>{metric.indicator}</th><td>{metric.forecast}</td><td>{metric.observed}</td><td>{metric.error ?? '—'}</td></tr>)}</tbody></table></div>
      <div className="forecast-assessment"><strong>Leitura do Cairu</strong><p>{record.assessment}</p></div>
      <footer><a className="text-link" href={record.forecastUrl} target="_blank" rel="noreferrer">{record.forecastSource} <ExternalLink size={12}/></a>{record.resultSources.map(source => <a className="text-link" href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.label} <ExternalLink size={12}/></a>)}</footer>
    </article>)}</div>
  </>
}
