import { ExternalLink, Scale, Target } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { forecastRecords, type ForecastStatus } from '@/content/forecasts'
import { useTranslation } from '@/lib/i18n'

const statusLabels: Record<ForecastStatus, string> = {
  'direction-consistent':'Direção compatível', missed:'Não se confirmou', mixed:'Resultado misto', pending:'Pendente',
}

/** Compare frozen public forecasts with later releases without assigning a reputation score. */
export function ForecastsPage() {
  const { t } = useTranslation()
  return <>
    <div className="page-intro"><div><div className="eyebrow">{t('forecasts.eyebrow')}</div><h1>{t('forecasts.title')}</h1><p>{t('forecasts.description')}</p></div></div>
    <div className="notice"><Scale size={18}/><p>{t('forecasts.caution')}</p></div>
    <section className="forecast-method panel" aria-labelledby="forecast-method-title">
      <div className="panel-heading"><div><div className="eyebrow">REGRA DE AUDITORIA</div><h2 id="forecast-method-title">A previsão fica congelada antes de conhecermos o resultado</h2></div><Target size={21}/></div>
      <ol><li>Guardar texto, data, horizonte e fonte original ou qualidade da cópia.</li><li>Comparar conceitos iguais e usar o resultado oficial revisado.</li><li>Calcular erro apenas quando houver número; afirmação vaga não recebe precisão inventada.</li><li>Manter previsões futuras como pendentes, sem antecipar acerto ou erro.</li></ol>
    </section>
    <div className="forecast-list">{forecastRecords.map(record => <article className={`panel forecast-card status-${record.status}`} key={record.id}>
      <header><div><span>{record.issuedLabel} · alvo {record.target}</span><h2>{record.forecaster}</h2></div><Badge variant="outline">{statusLabels[record.status]}</Badge></header>
      <blockquote>{record.statement}</blockquote>
      <p className="forecast-evidence"><strong>Qualidade da evidência.</strong> {record.evidence}</p>
      <div className="forecast-table-wrap"><table><thead><tr><th>Indicador</th><th>Previsão</th><th>Resultado observado</th><th>Diferença</th></tr></thead><tbody>{record.metrics.map(metric => <tr key={metric.indicator}><th>{metric.indicator}</th><td>{metric.forecast}</td><td>{metric.observed}</td><td>{metric.error ?? '—'}</td></tr>)}</tbody></table></div>
      <div className="forecast-assessment"><strong>Leitura do Observatório</strong><p>{record.assessment}</p></div>
      <footer><a className="text-link" href={record.forecastUrl} target="_blank" rel="noreferrer">{record.forecastSource} <ExternalLink size={12}/></a>{record.resultSources.map(source => <a className="text-link" href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.label} <ExternalLink size={12}/></a>)}</footer>
    </article>)}</div>
  </>
}
