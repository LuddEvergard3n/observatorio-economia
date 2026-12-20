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
const englishAreas: Record<RiskArea, { label: string; description: string }> = {
  activity: { label:'Activity', description:'GDP, IBC-Br, industry, retail and services' }, households: { label:'Households', description:'employment, unemployment, arrears and debt service' }, companies: { label:'Companies', description:'investment, credit and real borrowing costs' }, fiscal: { label:'Fiscal', description:'primary balance and debt interest' }, inflation: { label:'Inflation', description:'expectations and anchoring' }, external: { label:'External sector', description:'exchange rate, reserves and current account' },
}
const englishStates: Record<RiskState, string> = { slowdown:'Slowdown', neutral:'Neutral', expansion:'Expansion', unavailable:'Unavailable' }
const englishUnits: Record<string, string> = { gdp:'% quarter-on-quarter', ibc:'% over 3 months', industry:'% over 3 months', retail:'% over 3 months', services:'% over 3 months', investment:'p.p. over 1 year', jobs:'jobs/month', unemployment:'p.p. over 3 months', 'default-pf':'p.p. over 3 months', commitment:'% of income', 'default-pj':'p.p. over 3 months', 'real-rate':'% per year', primary:'% of GDP', 'interest-cost':'% of GDP', expectations:'% over 12 months', exchange:'% over 3 months', reserves:'% over 6 months', 'current-account':'US$ million/month' }
const englishSignals: Record<string, { name: string; reading: string; rule: string }> = {
  gdp: { name:'Seasonally adjusted quarterly GDP', reading:'Change against the immediately preceding quarter.', rule:'≤ −0.1% slowdown; −0.1% to +0.3% neutral; ≥ +0.3% expansion.' }, ibc: { name:'IBC-Br', reading:'Average of the latest 3 months against the previous 3.', rule:'≤ −0.3% slowdown; −0.3% to +0.3% neutral; ≥ +0.3% expansion.' }, industry: { name:'Industrial production', reading:'Average of the latest 3 months against the previous 3.', rule:'≤ −0.3% slowdown; −0.3% to +0.3% neutral; ≥ +0.3% expansion.' }, retail: { name:'Retail sales', reading:'Average of the latest 3 months against the previous 3.', rule:'≤ −0.3% slowdown; −0.3% to +0.3% neutral; ≥ +0.3% expansion.' }, services: { name:'Services volume', reading:'Average of the latest 3 months against the previous 3.', rule:'≤ −0.3% slowdown; −0.3% to +0.3% neutral; ≥ +0.3% expansion.' }, investment: { name:'Investment', reading:'Change in fixed capital formation as a share of GDP over the latest available years.', rule:'≤ −0.3 p.p. slowdown; −0.3 to +0.3 p.p. neutral; ≥ +0.3 p.p. expansion.' }, jobs: { name:'Formal employment', reading:'Average net change in formal jobs over the latest 3 months.', rule:'≤ 0 slowdown; 0 to 100,000 neutral; ≥ 100,000 expansion.' }, unemployment: { name:'Unemployment', reading:'Change in the rate over three monthly references.', rule:'Rise ≥ 0.3 p.p. slowdown; middle range neutral; fall ≥ 0.3 p.p. expansion.' }, 'default-pf': { name:'Household credit arrears', reading:'Change in the share of the portfolio overdue by more than 90 days.', rule:'Rise ≥ 0.2 p.p. slowdown; middle range neutral; fall ≥ 0.2 p.p. expansion.' }, commitment: { name:'Debt service burden', reading:'Share of monthly income committed to debt service.', rule:'≥ 28% slowdown; 22% to 28% neutral; ≤ 22% expansion.' }, 'default-pj': { name:'Corporate credit arrears', reading:'Change in the share of the portfolio overdue by more than 90 days.', rule:'Rise ≥ 0.2 p.p. slowdown; middle range neutral; fall ≥ 0.2 p.p. expansion.' }, 'real-rate': { name:'Ex ante real interest rate', reading:'Effective Selic discounted by the 12-month Focus IPCA expectation using Fisher’s formula.', rule:'≥ 6% slowdown; 2% to 6% neutral; ≤ 2% expansion.' }, primary: { name:'Primary fiscal balance', reading:'Accumulated result over 12 months; positive means a surplus.', rule:'≤ −1% slowdown; −1% to 0 neutral; ≥ 0 expansion.' }, 'interest-cost': { name:'Debt interest cost', reading:'Nominal public-sector interest accumulated over 12 months.', rule:'≥ 7% slowdown; 5% to 7% neutral; ≤ 5% expansion.' }, expectations: { name:'Inflation expectation', reading:'Smoothed Focus median for the following 12 months.', rule:'≥ 4.5% slowdown; 3.5% to 4.5% neutral; ≤ 3.5% expansion.' }, exchange: { name:'Exchange rate', reading:'Change in the PTAX selling rate over roughly 3 business months.', rule:'Rise ≥ 8% slowdown; middle range neutral; fall ≥ 8% expansion.' }, reserves: { name:'International reserves', reading:'Change in the liquidity stock over roughly 6 business months.', rule:'Fall ≥ 5% slowdown; middle range neutral; rise ≥ 5% expansion.' }, 'current-account': { name:'Current account', reading:'Difference between the latest 3-month average and the same months one year earlier.', rule:'Deterioration ≥ US$2bn/month slowdown; middle range neutral; improvement ≥ US$2bn/month expansion.' },
}

function displayValue(signal: RiskSignal, english = false) {
  if (signal.value === null) return '—'
  const digits = signal.unit.includes('vínculos') || signal.unit.includes('US$') ? 0 : 2
  return new Intl.NumberFormat(english ? 'en-US' : 'pt-BR', { minimumFractionDigits:digits, maximumFractionDigits:digits, signDisplay:signal.value === 0 ? 'auto' : 'always' }).format(signal.value)
}

/** Present an auditable signal dashboard without converting it into a recession probability. */
export function RiskMonitorPage({ manifest }: { manifest: Manifest }) {
  const { locale, t } = useTranslation()
  const english = locale === 'en'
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
    <div className="page-intro risk-intro"><div><div className="eyebrow">{t('risk.eyebrow')}</div><h1>{t('risk.title')}</h1><p>{t('risk.description')}</p></div><a className="button-link" href="#sources">{english ? 'Sources and coverage' : 'Fontes e cobertura'} <ArrowUpRight size={15}/></a></div>
    <div className="notice risk-caution"><ShieldCheck size={18}/><p><strong>{english ? 'This is not an automatic forecast.' : 'Não é uma previsão automática.'}</strong> {english ? 'Cairu does not claim that a recession will occur. It counts observed signals using public rules, without weights, invented probabilities or replacing missing data with zero.' : 'O Cairu não afirma que haverá recessão. Ele conta sinais observados com regras públicas, sem pesos, probabilidade inventada ou substituição de dado ausente por zero.'}</p></div>
    {loading ? <div className="initial-loading" role="status"><Gauge/><p>{english ? 'Loading published signals...' : 'Carregando os sinais publicados...'}</p></div> : <>
      <section className="risk-score" aria-labelledby="risk-score-title">
        <div><div className="eyebrow">{english ? 'LATEST AVAILABLE SET' : 'LEITURA DO ÚLTIMO CONJUNTO DISPONÍVEL'}</div><h2 id="risk-score-title">{english ? `${totals.slowdown} of ${classified} indicators point to a slowdown` : `${totals.slowdown} de ${classified} indicadores apontam desaceleração`}</h2><p>{english ? `${totals.neutral} are neutral; ${totals.expansion} point to expansion${totals.unavailable ? `; ${totals.unavailable} are unavailable` : ''}. Reference periods vary by source calendar.` : `${totals.neutral} estão neutros; ${totals.expansion} apontam expansão${totals.unavailable ? `; ${totals.unavailable} estão indisponíveis` : ''}. As referências variam conforme o calendário de cada fonte.`}</p></div>
        <dl><div className="slowdown"><dt>{english ? 'Slowdown' : 'Desaceleração'}</dt><dd>{totals.slowdown}</dd></div><div className="neutral"><dt>{english ? 'Neutral' : 'Neutros'}</dt><dd>{totals.neutral}</dd></div><div className="expansion"><dt>{english ? 'Expansion' : 'Expansão'}</dt><dd>{totals.expansion}</dd></div></dl>
      </section>
      <div className="risk-area-grid">{areas.map(area => {
        const members = signals.filter(item => item.area === area.id), counts = summarizeRisk(members)
        const available = members.length - counts.unavailable
        const areaState: RiskState = !available ? 'unavailable' : counts.slowdown > counts.expansion ? 'slowdown' : counts.expansion > counts.slowdown ? 'expansion' : 'neutral'
        const areaCopy = english ? englishAreas[area.id] : area, label = english ? englishStates[areaState] : stateLabels[areaState]
        return <section className={`risk-area panel state-${areaState}`} key={area.id}><header><div><span>{english ? areaCopy.label : area.label}</span><small>{english ? areaCopy.description : area.description}</small></div><strong>{label}</strong></header><div className="risk-area-bar" aria-label={english ? `${counts.slowdown} slowdown, ${counts.neutral} neutral, ${counts.expansion} expansion` : `${counts.slowdown} desaceleração, ${counts.neutral} neutros, ${counts.expansion} expansão`}><i className="slowdown" style={{ flex:counts.slowdown }}/><i className="neutral" style={{ flex:counts.neutral }}/><i className="expansion" style={{ flex:counts.expansion }}/></div><p>{english ? `${counts.slowdown} slowdown · ${counts.neutral} neutral · ${counts.expansion} expansion` : `${counts.slowdown} em desaceleração · ${counts.neutral} neutros · ${counts.expansion} em expansão`}</p></section>
      })}</div>
      <section className="panel risk-ledger" aria-labelledby="risk-ledger-title"><div className="panel-heading"><div><div className="eyebrow">{english ? 'SIGNALS AND RULES' : 'SINAIS E REGRAS'}</div><h2 id="risk-ledger-title">{english ? 'Why the score looks this way' : 'Por que o placar está assim'}</h2><p>{english ? 'Open a series to check the complete data. The monitor rule appears in the last column.' : 'Abra a série para conferir o dado completo. A regra usada pelo monitor aparece na última coluna.'}</p></div><Info size={20}/></div><div className="risk-table-wrap"><table><thead><tr><th>{english ? 'Indicator' : 'Indicador'}</th><th>{english ? 'Area' : 'Área'}</th><th>{english ? 'Latest reading' : 'Última leitura'}</th><th>{english ? 'Signal' : 'Sinal'}</th><th>{english ? 'Public rule' : 'Regra pública'}</th></tr></thead><tbody>{signals.map(item => {
        const entry = manifest.indicators.find(candidate => candidate.definition.id === item.sourceId)
        const copy = englishSignals[item.id]
        return <tr key={item.id}><th><a href={`#indicator/${item.sourceId}`}>{english && copy ? copy.name : item.name} <ArrowUpRight size={11}/></a><small>{english && copy ? copy.reading : item.reading}</small></th><td>{english ? englishAreas[item.area].label : areas.find(area => area.id === item.area)?.label}</td><td><strong>{displayValue(item, english)}</strong> {item.value !== null && (english ? englishUnits[item.id] ?? item.unit : item.unit)}<small>{item.period ? period(item.period, entry?.definition.frequency ?? 'monthly') : (english ? 'no valid data' : 'sem dado válido')}</small></td><td><span className={`risk-state state-${item.state}`}>{english ? englishStates[item.state] : stateLabels[item.state]}</span></td><td>{english && copy ? copy.rule : item.rule}</td></tr>
      })}</tbody></table></div></section>
      <div className="notice risk-method-note"><AlertTriangle size={18}/><p><strong>{english ? 'Interpretation limit.' : 'Limite de interpretação.'}</strong> {english ? 'Thresholds are simple editorial screening rules, not econometric estimates. Signals may diverge, revisions may change past readings and recessions are dated retrospectively by Codace/FGV.' : 'Os limiares são regras editoriais simples para triagem, não estimativas econométricas. Sinais podem divergir, revisões podem alterar leituras passadas e recessão é datada retrospectivamente pelo Codace/FGV.'}</p></div>
    </>}
  </>
}
