import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowUpRight, Gauge, Info, ShieldCheck } from 'lucide-react'
import { getDataset } from '@/lib/data'
import { evaluateRisk, riskDatasetIds, summarizeRisk, type RiskArea, type RiskSignal, type RiskState } from '@/lib/risk'
import { period } from '@/lib/format'
import { useTranslation } from '@/lib/i18n'
import type { Dataset, Manifest } from '@/lib/types'

const areas: { id: RiskArea; label: string; description: string }[] = [
  { id:'activity', label:'Atividade', description:'PIB, IBC-Br, indústria, varejo e serviços' },
  { id:'households', label:'Famílias', description:'emprego, desemprego, inadimplência e renda comprometida' },
  { id:'companies', label:'Empresas', description:'investimento, crédito e custo real do dinheiro' },
  { id:'fiscal', label:'Fiscal', description:'resultado primário e juros da dívida' },
  { id:'inflation', label:'Inflação', description:'expectativas e grau de ancoragem' },
  { id:'external', label:'Setor externo', description:'câmbio, reservas e conta corrente' },
]
const stateLabels: Record<RiskState, string> = { slowdown:'Desaceleração', neutral:'Neutro', expansion:'Expansão', unavailable:'Indisponível' }

function displayValue(signal: RiskSignal) {
  if (signal.value === null) return '—'
  const digits = signal.unit.includes('vínculos') || signal.unit.includes('US$') ? 0 : 2
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits:digits, maximumFractionDigits:digits, signDisplay:signal.value === 0 ? 'auto' : 'always' }).format(signal.value)
}

/** Present an auditable signal dashboard without converting it into a recession probability. */
export function RiskMonitorPage({ manifest }: { manifest: Manifest }) {
  const { t } = useTranslation()
  const [datasets, setDatasets] = useState<Map<string, Dataset>>(new Map())
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    Promise.allSettled(riskDatasetIds.map(id => getDataset(id, manifest.generatedAt))).then(results => {
      if (!active) return
      const available = new Map<string, Dataset>()
      results.forEach((result, index) => { if (result.status === 'fulfilled') available.set(riskDatasetIds[index], result.value) })
      setDatasets(available); setLoading(false)
    })
    return () => { active = false }
  }, [manifest.generatedAt])
  const signals = useMemo(() => evaluateRisk(datasets), [datasets])
  const totals = summarizeRisk(signals)
  const classified = signals.length - totals.unavailable
  return <>
    <div className="page-intro risk-intro"><div><div className="eyebrow">{t('risk.eyebrow')}</div><h1>{t('risk.title')}</h1><p>{t('risk.description')}</p></div><a className="button-link" href="#sources">Fontes e cobertura <ArrowUpRight size={15}/></a></div>
    <div className="notice risk-caution"><ShieldCheck size={18}/><p><strong>Não é uma previsão automática.</strong> O Cairu não afirma que haverá recessão. Ele conta sinais observados com regras públicas, sem pesos, probabilidade inventada ou substituição de dado ausente por zero.</p></div>
    {loading ? <div className="initial-loading" role="status"><Gauge/><p>Carregando os sinais publicados...</p></div> : <>
      <section className="risk-score" aria-labelledby="risk-score-title">
        <div><div className="eyebrow">LEITURA DO ÚLTIMO CONJUNTO DISPONÍVEL</div><h2 id="risk-score-title">{totals.slowdown} de {classified} indicadores apontam desaceleração</h2><p>{totals.neutral} estão neutros; {totals.expansion} apontam expansão{totals.unavailable ? `; ${totals.unavailable} estão indisponíveis` : ''}. As referências variam conforme o calendário de cada fonte.</p></div>
        <dl><div className="slowdown"><dt>Desaceleração</dt><dd>{totals.slowdown}</dd></div><div className="neutral"><dt>Neutros</dt><dd>{totals.neutral}</dd></div><div className="expansion"><dt>Expansão</dt><dd>{totals.expansion}</dd></div></dl>
      </section>
      <div className="risk-area-grid">{areas.map(area => {
        const members = signals.filter(item => item.area === area.id), counts = summarizeRisk(members)
        const available = members.length - counts.unavailable
        const areaState: RiskState = !available ? 'unavailable' : counts.slowdown > counts.expansion ? 'slowdown' : counts.expansion > counts.slowdown ? 'expansion' : 'neutral'
        return <section className={`risk-area panel state-${areaState}`} key={area.id}><header><div><span>{area.label}</span><small>{area.description}</small></div><strong>{stateLabels[areaState]}</strong></header><div className="risk-area-bar" aria-label={`${counts.slowdown} desaceleração, ${counts.neutral} neutros, ${counts.expansion} expansão`}><i className="slowdown" style={{ flex:counts.slowdown }}/><i className="neutral" style={{ flex:counts.neutral }}/><i className="expansion" style={{ flex:counts.expansion }}/></div><p>{counts.slowdown} em desaceleração · {counts.neutral} neutros · {counts.expansion} em expansão</p></section>
      })}</div>
      <section className="panel risk-ledger" aria-labelledby="risk-ledger-title"><div className="panel-heading"><div><div className="eyebrow">SINAIS E REGRAS</div><h2 id="risk-ledger-title">Por que o placar está assim</h2><p>Abra a série para conferir o dado completo. A regra usada pelo monitor aparece na última coluna.</p></div><Info size={20}/></div><div className="risk-table-wrap"><table><thead><tr><th>Indicador</th><th>Área</th><th>Última leitura</th><th>Sinal</th><th>Regra pública</th></tr></thead><tbody>{signals.map(item => {
        const entry = manifest.indicators.find(candidate => candidate.definition.id === item.sourceId)
        return <tr key={item.id}><th><a href={`#indicator/${item.sourceId}`}>{item.name} <ArrowUpRight size={11}/></a><small>{item.reading}</small></th><td>{areas.find(area => area.id === item.area)?.label}</td><td><strong>{displayValue(item)}</strong> {item.value !== null && item.unit}<small>{item.period ? period(item.period, entry?.definition.frequency ?? 'monthly') : 'sem dado válido'}</small></td><td><span className={`risk-state state-${item.state}`}>{stateLabels[item.state]}</span></td><td>{item.rule}</td></tr>
      })}</tbody></table></div></section>
      <div className="notice risk-method-note"><AlertTriangle size={18}/><p><strong>Limite de interpretação.</strong> Os limiares são regras editoriais simples para triagem, não estimativas econométricas. Sinais podem divergir, revisões podem alterar leituras passadas e recessão é datada retrospectivamente pelo Codace/FGV.</p></div>
    </>}
  </>
}
