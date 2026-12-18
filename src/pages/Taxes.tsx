import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Info, Landmark, ReceiptText, Scale, WalletCards } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { SeriesPanel } from '@/components/SeriesPanel'
import { CitizenWallet } from '@/components/CitizenWallet'
import { federalTaxChanges, subnationalTaxAuthorizations, taxAdministrationSummaries, taxExposureHighlights, taxOutcomeFulfillment, taxOutcomes, type TaxChangeKind, type TaxChangeStatus } from '@/content/taxes'
import { useDataset } from '@/lib/data'
import { annualPurchasingPower, linearAnnualEstimate, number } from '@/lib/format'
import { localizedIndicator, useTranslation } from '@/lib/i18n'
import type { Dataset, Indicator, Manifest } from '@/lib/types'

const Chart = lazy(() => import('@/components/Chart'))
const StateFiscalChart = lazy(() => import('@/components/StateFiscalChart'))
const brazil = [{ id: 'BRA', name: 'Brasil', region: 'Latin America', color: '#08745a' }]
const taxBurden2025 = 4_127_232_000_000
const definition: Indicator = { id: 'purchasing-power-year', name: 'Variação anual do poder de compra', code: 'derived:ipca-monthly', category: 'prices', unit: '% no ano', frequency: 'annual', provider: 'derived', source: 'IBGE · IPCA', sourceUrl: 'https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9256-ipca.html', description: 'Quanto o mesmo valor nominal ganhou ou perdeu em capacidade de comprar a cesta do IPCA em cada ano.', notes: 'Cálculo: 1 dividido pelo fator acumulado do IPCA no ano, menos 1. Exige os 12 meses; não soma taxas.', statusDefault: 'derived' }

/** Present audited tax creations separately from increases, replacements and aggregate household purchasing power. */
export function TaxesPage({ manifest, dark }: { manifest: Manifest; dark: boolean }) {
  const { locale, t } = useTranslation()
  const [now, setNow] = useState(() => new Date())
  const [administration, setAdministration] = useState('all')
  const [kind, setKind] = useState<'all' | TaxChangeKind>('all')
  const [status, setStatus] = useState<'all' | TaxChangeStatus>('all')
  const householdEntries = ['household-income-mean', 'household-income-median', 'household-debt', 'income-commitment'].flatMap(id => manifest.indicators.filter(entry => entry.definition.id === id))
  const [householdId, setHouseholdId] = useState(householdEntries[0]?.definition.id ?? '')
  const householdEntry = householdEntries.find(entry => entry.definition.id === householdId) ?? householdEntries[0]
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer) }, [])
  const meter = linearAnnualEstimate(taxBurden2025, now)
  const money = (value: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value)
  const { data, error, loading } = useDataset('ipca-monthly', manifest.generatedAt)
  const purchasingPower = useMemo<Dataset | null>(() => data ? { schemaVersion: 1, id: definition.id, retrievedAt: data.retrievedAt, sourceNote: definition.notes, provenance: data.provenance, series: [{ country: 'BRA', observations: annualPurchasingPower(data.series.find(series => series.country === 'BRA')?.observations ?? []) }] } : null, [data])
  const earlyYears = purchasingPower?.series[0].observations.filter(point => Number(point.period) < 1995) ?? []
  const latestYear = Math.min(2026, Number(purchasingPower?.series[0].observations.at(-1)?.period ?? 2026))
  const filteredTaxChanges = useMemo(() => federalTaxChanges.filter(change =>
    (administration === 'all' || change.administration === administration) &&
    (kind === 'all' || change.kind === kind) &&
    (status === 'all' || change.status === status)
  ), [administration, kind, status])
  return <>
    <div className="page-intro"><div><div className="eyebrow">{t('taxes.eyebrow')}</div><h1>{t('taxes.title')}</h1><p>{t('taxes.description')}</p></div></div>
    <div className="notice"><Scale size={18}/><p><strong>{t('taxes.scopeTitle')}</strong> {t('taxes.scope')}</p></div>
    <section className="panel tax-exposure" aria-labelledby="tax-exposure-title">
      <div className="panel-heading"><div><div className="eyebrow">INCIDÊNCIA SETORIAL</div><h2 id="tax-exposure-title">O que a classificação agregada esconde</h2><p>Uma reforma pode substituir tributos no total e, ainda assim, criar carga nova para produtos ou regimes específicos.</p></div><Info size={21}/></div>
      <div className="tax-exposure-grid">{taxExposureHighlights.map(item => <article key={item.id}>
        <h3>{item.title}</h3><dl><div><dt>Antes</dt><dd>{item.before}</dd></div><div><dt>Depois</dt><dd>{item.after}</dd></div></dl>
        <p>{item.caution}</p><a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.sourceLabel} <ExternalLink size={12}/></a>
      </article>)}</div>
    </section>
    <section className="panel state-fiscal-panel">
      <div className="panel-heading"><div><div className="eyebrow">{t('taxes.statesEyebrow')}</div><h2>{t('taxes.statesTitle')}</h2><p>{t('taxes.statesDescription')}</p></div><Landmark size={21}/></div>
      <Suspense fallback={<div className="chart-loading">{t('series.preparing')}</div>}><StateFiscalChart dark={dark}/></Suspense>
      <div className="state-fiscal-sources"><p>{t('taxes.statesCaution')}</p><div><a href="https://www.gov.br/receitafederal/dados/arrecadacao-estado.csv/view" target="_blank" rel="noreferrer">{t('taxes.revenueSource')} <ExternalLink size={11}/></a><a href="https://www.tesourotransparente.gov.br/ckan/dataset/transferencias-da-uniao-total-por-estado" target="_blank" rel="noreferrer">{t('taxes.transferSource')} <ExternalLink size={11}/></a></div></div>
    </section>
    <section className="tax-meter" aria-labelledby="tax-meter-title">
      <div className="tax-meter-top"><div><div className="eyebrow">{t('taxes.meterEyebrow')}</div><h2 id="tax-meter-title">{t('taxes.meterTitle', { year: now.getFullYear() })}</h2></div><Badge variant="outline">{t('taxes.estimate')}</Badge></div>
      <strong className="tax-meter-value" aria-label={money(meter.accumulated)}>{money(meter.accumulated)}</strong>
      <div className="tax-meter-track" aria-hidden="true"><span style={{ width: `${meter.progress * 100}%` }}/></div>
      <div className="tax-meter-stats"><div><span>{t('taxes.perSecond')}</span><strong>{money(meter.perSecond)}</strong></div><div><span>{t('taxes.perDay')}</span><strong>{money(meter.perDay)}</strong></div><div><span>{t('taxes.yearProgress')}</span><strong>{number(meter.progress * 100, 1)}%</strong></div></div>
      <p>{t('taxes.meterMethod')} <a href="https://cdn.tesouro.gov.br/sistemas-internos/apex/producao/sistemas/thot/arquivos/publicacoes/54334_1699660/Boletim_CTB_2025.pdf" target="_blank" rel="noreferrer">{t('taxes.openBasis')} <ExternalLink size={11}/></a></p>
    </section>
    <section className="tax-summary" aria-label={t('taxes.burdenTitle')}>
      <article className="panel"><span>1991</span><strong>25,24%</strong><small>{t('taxes.gdp')}</small></article>
      <article className="panel"><span>2024</span><strong>32,32%</strong><small>{t('taxes.gdp')}</small></article>
      <article className="panel"><span>2025</span><strong>32,40%</strong><small>{t('taxes.gdp')}</small></article>
      <article className="panel accent"><span>1991–2025</span><strong>+7,16 p.p.</strong><small>{t('taxes.change')}</small></article>
    </section>
    <p className="small-note tax-summary-note">{t('taxes.burdenNote')} <a href="https://portalantigo.ipea.gov.br/agencia/images/stories/PDFs/TDs/td_0583.pdf" target="_blank" rel="noreferrer">Ipea 1991 <ExternalLink size={11}/></a> · <a href="https://www.gov.br/tesouronacional/pt-br/noticias/carga-tributaria-bruta-do-governo-geral-atinge-32-40-do-pib-em-2025" target="_blank" rel="noreferrer">Tesouro 2025 <ExternalLink size={11}/></a></p>

    <section className="panel tax-outcomes" aria-labelledby="tax-outcomes-title">
      <div className="panel-heading"><div><div className="eyebrow">PROMESSA CONTRA RESULTADO</div><h2 id="tax-outcomes-title">Quanto o governo estimou e quanto conseguiu arrecadar</h2><p>O percentual só aparece quando previsão, período e receita realizada são atribuíveis à mesma medida. Total de um tributo não é tratado como arrecadação adicional da mudança.</p></div><Scale size={21}/></div>
      <div className="tax-outcome-list">{taxOutcomes.map(outcome => {
        const fulfillment = taxOutcomeFulfillment(outcome)
        return <article key={outcome.id}>
          <header><div><Badge variant="outline">{outcome.forecastPeriod}</Badge><h3>{outcome.measure}</h3></div><strong>{fulfillment === null ? 'Não comparável' : `${number(fulfillment, 1)}%`}</strong></header>
          <div className="tax-outcome-values"><div><span>Governo estimou</span><strong>R$ {number(outcome.forecastBillions, outcome.forecastBillions < 10 ? 2 : 1)} bi</strong></div><div><span>Arrecadação identificada</span><strong>{outcome.realizedBillions === null ? 'Não isolada' : `R$ ${number(outcome.realizedBillions, outcome.realizedBillions < 10 ? 2 : 1)} bi`}</strong><small>{outcome.realizedPeriod}</small></div><div><span>Cumprimento comparável</span><strong>{fulfillment === null ? '—' : `${number(fulfillment, 1)}%`}</strong><small>{outcome.comparability === 'partial-period' ? 'período parcial' : outcome.comparability === 'not-isolated' ? 'resultado agregado' : 'mesma medida e período'}</small></div></div>
          {outcome.resultContext && <p className="tax-outcome-context"><Info size={14}/>{outcome.resultContext}</p>}
          <details><summary>Ver base, incidência e desdobramentos</summary><dl><div><dt>Base tributada</dt><dd>{outcome.base}</dd></div><div><dt>Alíquota ou regra</dt><dd>{outcome.rateChange}</dd></div><div><dt>Incidência econômica provável</dt><dd>{outcome.incidence}</dd></div><div><dt>Canais econômicos</dt><dd>{outcome.channels}</dd></div><div><dt>Desfecho jurídico</dt><dd>{outcome.legalOutcome}</dd></div><div><dt>Alteração posterior</dt><dd>{outcome.laterChange}</dd></div></dl></details>
          <footer><a className="text-link" href={outcome.forecastSource.url} target="_blank" rel="noreferrer">Previsão: {outcome.forecastSource.label} <ExternalLink size={12}/></a><a className="text-link" href={outcome.resultSource.url} target="_blank" rel="noreferrer">Resultado: {outcome.resultSource.label} <ExternalLink size={12}/></a></footer>
        </article>
      })}</div>
      <p className="small-note tax-outcomes-note"><strong>Escopo atual:</strong> quatro medidas com previsão fiscal oficial localizada. As demais mudanças continuam no inventário abaixo, mas não recebem um “realizado” artificial quando a Receita não publica identificação suficiente.</p>
    </section>

    <CitizenWallet/>

    <section className="panel purchasing-panel">
      <div className="panel-heading"><div><div className="eyebrow">{t('taxes.wallet')}</div><h2>{t('taxes.powerTitle')}</h2><p>{t('taxes.powerDescription')}</p></div><WalletCards size={21}/></div>
      {loading ? <div className="chart-loading">{t('series.loading')}</div> : error || !purchasingPower ? <div className="notice warning"><Info size={16}/><p>{error ?? t('series.unavailable')}</p></div> : <><div className="early-power"><span>{t('taxes.earlyYears')}</span>{earlyYears.map(point => <div key={point.period}><small>{point.period}</small><strong>{number(point.value, 1)}%</strong></div>)}</div><Suspense fallback={<div className="chart-loading">{t('series.preparing')}</div>}><Chart data={purchasingPower} definition={definition} countries={brazil} from={1995} to={latestYear} dark={dark} height={360}/></Suspense></>}
      <p className="small-note power-note">{t('taxes.powerNote')}</p>
    </section>

    {householdEntry && <section className="household-section" aria-labelledby="household-title">
      <div className="section-title"><span>{t('taxes.householdEyebrow')}</span><h2 id="household-title">{t('taxes.householdTitle')}</h2><p>{t('taxes.householdDescription')}</p></div>
      <div className="panel module-picker"><span className="field-label">{t('compare.indicator')}</span><div>{householdEntries.map(entry => <button key={entry.definition.id} className={`country-chip ${entry.definition.id === householdEntry.definition.id ? 'selected' : ''}`} aria-pressed={entry.definition.id === householdEntry.definition.id} onClick={() => setHouseholdId(entry.definition.id)}>{localizedIndicator(locale, entry.definition.id, entry.definition.name, 'name')}</button>)}</div></div>
      <SeriesPanel key={householdEntry.definition.id} entry={householdEntry} countries={manifest.countries.filter(country => country.id === 'BRA')} from={2005} to={2026} version={manifest.generatedAt} dark={dark}/>
    </section>}

    <div className="section-title tax-ledger-title"><span>{t('taxes.ledgerEyebrow')}</span><h2>{t('taxes.ledgerTitle')}</h2><p>{t('taxes.ledgerDescription')}</p></div>
    <section className="tax-government-grid" aria-label={t('taxes.governmentSummary')}>
      {taxAdministrationSummaries.map(summary => <button key={summary.administration} className={administration === summary.administration ? 'selected' : ''} aria-pressed={administration === summary.administration} onClick={() => setAdministration(current => current === summary.administration ? 'all' : summary.administration)}>
        <span>{summary.administration}</span><strong>{summary.changes}</strong><small>{summary.higher} {t('taxes.higher')} · {summary.lower} {t('taxes.lower')} · {summary.replacements} {t('taxes.replacements')}</small>
      </button>)}
    </section>
    <div className="panel tax-ledger-filters">
      <label><span>{t('taxes.government')}</span><select value={administration} onChange={event => setAdministration(event.target.value)}><option value="all">{t('taxes.all')}</option>{taxAdministrationSummaries.map(summary => <option key={summary.administration} value={summary.administration}>{summary.administration}</option>)}</select></label>
      <label><span>{t('taxes.action')}</span><select value={kind} onChange={event => setKind(event.target.value as 'all' | TaxChangeKind)}><option value="all">{t('taxes.all')}</option>{(['creation','replacement','increase','decrease','base-expansion','base-restriction','extinction','transition'] as TaxChangeKind[]).map(value => <option key={value} value={value}>{t(`taxes.kind.${value}`)}</option>)}</select></label>
      <label><span>{t('taxes.legalStatus')}</span><select value={status} onChange={event => setStatus(event.target.value as 'all' | TaxChangeStatus)}><option value="all">{t('taxes.all')}</option>{(['active','ended','transition','temporary','partly-overturned'] as TaxChangeStatus[]).map(value => <option key={value} value={value}>{t(`taxes.status.${value}`)}</option>)}</select></label>
      <div className="tax-result-count" aria-live="polite"><strong>{filteredTaxChanges.length}</strong><span>{t('taxes.results')}</span></div>
    </div>
    <div className="tax-ledger">{filteredTaxChanges.map(item => <article className="panel tax-card" key={item.id}>
      <div className="tax-card-head"><span className="tax-year">{item.year}</span><div><h3>{item.name}</h3><div className="tax-badges"><Badge variant="outline">{t(`taxes.kind.${item.kind}`)}</Badge><Badge variant="outline">{t(`taxes.status.${item.status}`)}</Badge></div></div><ReceiptText size={18}/></div>
      <dl><div><dt>{t('taxes.effective')}</dt><dd>{item.effective}</dd></div><div><dt>{t('taxes.proposal')}</dt><dd>{item.proposal}</dd></div><div><dt>{t('taxes.proposer')}</dt><dd>{item.proposer}</dd></div><div><dt>{t('taxes.president')}</dt><dd>{item.president} · {item.administration}</dd></div><div><dt>{t('taxes.authority')}</dt><dd>{item.authority}</dd></div><div><dt>{t('taxes.law')}</dt><dd>{item.law}</dd></div><div><dt>{t('taxes.rate')}</dt><dd>{item.rate}</dd></div><div><dt>{t('taxes.incidence')}</dt><dd>{item.incidence}</dd></div></dl>
      <div className={`tax-impact effect-${item.effect}`}><Landmark size={15}/><div><span>{t('taxes.pocketImpact')}</span><strong>{t(`taxes.effect.${item.effect}`)}</strong><small>{item.impact}</small></div></div>
      <a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.sourceLabel} <ExternalLink size={12}/></a>
    </article>)}</div>
    <section className="panel local-tax-appendix">
      <div><div className="eyebrow">{t('taxes.localAppendixEyebrow')}</div><h2>{t('taxes.localAppendixTitle')}</h2><p>{t('taxes.localAppendixDescription')}</p></div>
      {subnationalTaxAuthorizations.map(item => <article key={item.id}><span>{item.year}</span><div><strong>{item.name}</strong><p>{item.impact}</p><a className="text-link" href={item.url} target="_blank" rel="noreferrer">{item.sourceLabel} <ExternalLink size={12}/></a></div></article>)}
    </section>
  </>
}
