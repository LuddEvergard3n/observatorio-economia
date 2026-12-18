import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { eventsForIndicator } from '../../src/content/events'
import { forecastError, forecastRecords, institutionalForecasts, summarizeInstitutionalForecasts } from '../../src/content/forecasts'
import { stateFiscalSnapshot } from '../../src/content/stateFiscal'
import { federalTaxChanges, subnationalTaxAuthorizations, summarizeTaxChanges, taxExposureHighlights, taxOutcomeFulfillment, taxOutcomes } from '../../src/content/taxes'
import { basketItems, businessBrackets, businessRatios, businessSummary, workHours } from '../../src/content/wallet'
import { completedIdmiDimensions, idmiDimensions, isIdmiProfilePackage, type IdmiProfile } from '../../src/lib/idmi'
import { annualPurchasingPower, chartPoints, compound, csvCell, growthSummary, linearAnnualEstimate, number } from '../../src/lib/format'
import { governmentStatistics } from '../../src/lib/governments'
import { evaluateRisk, summarizeRisk } from '../../src/lib/risk'
import { calculateStagnation, comparableCountryIds } from '../../src/lib/stagnation'
import type { Dataset } from '../../src/lib/types'

describe('IDMI 2023: profiles, variants and missing evidence', () => {
  it('accepts only the frozen 2023 profile schema and retains missing dimensions', () => {
    const profile: IdmiProfile = { country: 'BRA', variant: 'gold_market', reference_year: 2023, method: 'IDMI9-candidate-2023-rail-access', score: null, lower: 8, upper: 80, complete: false, missing_dimensions: ['D2'], tax_dimension: 'separate_context_not_in_index', dimensions: { D1: { score: 50, lower: 50, upper: 50, complete: true, missing: [] }, D2: { score: null, lower: 0, upper: 100, complete: false, missing: ['basket'] } } }
    expect(isIdmiProfilePackage([profile])).toBe(true)
    expect(completedIdmiDimensions(profile)).toBe(1)
    expect(isIdmiProfilePackage([{ ...profile, reference_year: 2024 }])).toBe(false)
  })

  it('ships the frozen package without a fabricated Brazilian score', () => {
    const packageData: unknown = JSON.parse(readFileSync(new URL('../../public/data/idmi-2023-profiles.json', import.meta.url), 'utf8'))
    expect(isIdmiProfilePackage(packageData)).toBe(true)

    const brazil = (packageData as IdmiProfile[]).find(profile => profile.country === 'BRA' && profile.variant === 'gold_market')
    expect(brazil).toMatchObject({ complete: false, score: null, reference_year: 2023 })
  })

  it('uses the reference report terminology for candidate dimensions', () => {
    expect(idmiDimensions.find(dimension => dimension.id === 'D5')?.name).toBe('Segurança letal')
    expect(idmiDimensions.find(dimension => dimension.id === 'D7')?.name).toBe('Eletricidade e acesso ferroviário')
    expect(idmiDimensions.find(dimension => dimension.id === 'D10')?.name).toBe('Serviços administrativos')
  })
})

describe('statistical presentation and exports', () => {
  it('groups annual values without hiding incomplete government coverage', () => {
    const result = governmentStatistics([
      { period:'2003', value:2, status:'published' }, { period:'2004', value:3, status:'published' },
      { period:'2006', value:4, status:'published' },
    ], { label:'Lula I', start:2003, end:2006 })
    expect(result).toMatchObject({ count:3, expected:4, average:3, cumulative:null, first:2, last:4 })
  })
  it('compounds rates instead of adding them and preserves gaps', () => {
    expect(compound([10, 10])).toBeCloseTo(21)
    expect(compound([10, null])).toBeNull()
    expect(compound([-101])).toBeNull()
    expect(number(null)).toBe('—')
    expect(number(0)).toBe('0,00')
  })
  it('summarizes the latest complete real-growth window', () => {
    const summary = growthSummary(Array.from({ length: 21 }, (_, index) => ({ period: String(2005 + index), value: 2, status:'published' })), 20)
    expect(summary).toMatchObject({ from:'2006', to:'2025', years:20 })
    expect(summary?.annualized).toBeCloseTo(2)
    expect(summary?.cumulative).toBeCloseTo(48.5947, 3)
    expect(growthSummary([{ period:'2025', value:2, status:'published' }], 20)).toBeNull()
  })
  it('turns a complete inflation year into the loss of nominal purchasing power', () => {
    const months = Array.from({ length: 12 }, (_, index) => ({ period: `1991-${String(index + 1).padStart(2, '0')}`, value: 1, status: 'published' }))
    expect(annualPurchasingPower(months)[0].value).toBeCloseTo(-11.2551, 3)
    expect(annualPurchasingPower(months.slice(0, 11))[0].value).toBeNull()
  })
  it('projects an annual tax total by the exact elapsed share of the calendar year', () => {
    const estimate = linearAnnualEstimate(366, new Date('2024-07-02T00:00:00Z'))
    expect(estimate.progress).toBe(0.5)
    expect(estimate.accumulated).toBe(183)
    expect(estimate.perDay).toBe(1)
  })
  it('keeps the 2023 state fiscal snapshot complete and internally consistent', () => {
    expect(stateFiscalSnapshot).toHaveLength(27)
    expect(new Set(stateFiscalSnapshot.map(row => row.uf)).size).toBe(27)
    expect(stateFiscalSnapshot.find(row => row.uf === 'SP')).toMatchObject({ revenueMillions:904983.7, transferMillions:19530.5 })
    expect(stateFiscalSnapshot.reduce((total, row) => total + row.revenueMillions, 0)).toBeCloseTo(2318120.1, 1)
    expect(stateFiscalSnapshot.reduce((total, row) => total + row.transferMillions, 0)).toBeCloseTo(260025.8, 1)
  })
  it('inserts null chart coordinates between available years', () => {
    const points = chartPoints([{ period: '2020', value: 5, status: 'published' }, { period: '2022', value: 7, status: 'published' }], 'annual', 2020, 2022)
    expect(points.map(p => p[1])).toEqual([5, null, 7])
  })
  it('neutralizes spreadsheet formulas without altering negative measurements', () => {
    expect(csvCell('=HYPERLINK("bad")')).toBe('"\'=HYPERLINK(""bad"")"')
    expect(csvCell(-5)).toBe('"-5"')
    expect(csvCell(null)).toBe('""')
  })
})

describe('historical chart context', () => {
  it('includes documented category context and honors explicit series links', () => {
    const hdiEvents = eventsForIndicator('hdi', 'development').map(event => event.id)
    const ipcaEvents = eventsForIndicator('ipca', 'prices').map(event => event.id)
    expect(hdiEvents).toEqual(expect.arrayContaining(['constitution', 'hdi2010', 'hdi2025']))
    expect(ipcaEvents).toContain('ipca2020')
    expect(ipcaEvents).not.toContain('ppp2021')
    expect(eventsForIndicator('electricity-dec', 'infrastructure').map(event => event.id)).not.toEqual(expect.arrayContaining(['sinisa2024', 'sanitation-law']))
    expect(eventsForIndicator('sewage-network', 'infrastructure').map(event => event.id)).toEqual(expect.arrayContaining(['sinisa2024', 'sanitation-law']))
  })
})

describe('federal tax change inventory', () => {
  it('keeps local authorizations outside federal totals and records institutional responsibility', () => {
    expect(federalTaxChanges[0]).toMatchObject({ year:1988, name:'CSLL', administration:'Sarney' })
    expect(new Set(federalTaxChanges.map(change => change.id)).size).toBe(federalTaxChanges.length)
    expect(federalTaxChanges.every(change => change.url.startsWith('https://'))).toBe(true)
    expect(federalTaxChanges.every(change => change.proposer && change.authority && change.incidence && change.impact)).toBe(true)
    expect(subnationalTaxAuthorizations).toHaveLength(1)
    expect(subnationalTaxAuthorizations[0]).toMatchObject({ name:'Cosip/CIP', kind:'authorization' })
  })

  it('summarizes unlike actions separately instead of producing a government score', () => {
    const summary = summarizeTaxChanges([
      federalTaxChanges.find(change => change.id === 'imports-2004')!,
      federalTaxChanges.find(change => change.id === 'cpmf-end-2007')!,
      federalTaxChanges.find(change => change.id === 'cofins-noncumulative-2003')!,
    ])[0]
    expect(summary).toMatchObject({ administration:'Lula I–II', changes:3, higher:1, lower:1, replacements:1 })
  })

  it('separates executive approval from congressional override in the Lula inventory', () => {
    expect(federalTaxChanges.filter(change => change.administration === 'Lula I–II')).toHaveLength(11)
    expect(federalTaxChanges.filter(change => change.administration === 'Lula III')).toHaveLength(20)
    expect(federalTaxChanges.find(change => change.id === 'payroll-extension-2023')?.authority).toContain('veto derrubado')
    expect(federalTaxChanges.find(change => change.id === 'small-imports-2024')?.authority).toContain('sem veto ao dispositivo')
    expect(federalTaxChanges.find(change => change.id === 'iof-2025')).toMatchObject({ status:'partly-overturned', effect:'higher' })
    expect(federalTaxChanges.find(change => change.id === 'reform-law-2025')).toMatchObject({ effect:'mixed', rate:expect.stringContaining('10,4% + IBS de 0,1%') })
    expect(federalTaxChanges.find(change => change.id === 'reform-law-2025')?.impact).toContain('antes com PIS/Cofins federal zero')
    expect(taxExposureHighlights.find(item => item.id === 'mineral-water-2027')).toMatchObject({ after:expect.stringContaining('10,4% + IBS de 0,1%') })
    expect(federalTaxChanges.find(change => change.id === 'benefits-2025')?.rate).toContain('10% da alíquota-padrão')
    expect(federalTaxChanges.find(change => change.id === 'benefits-2025')?.rate).toContain('20%')
  })

  it('calculates fulfillment only for an attributable measure and matching period', () => {
    expect(taxOutcomes).toHaveLength(4)
    expect(taxOutcomeFulfillment(taxOutcomes.find(outcome => outcome.id === 'oil-export-2023-outcome')!)).toBeCloseTo(44.01, 2)
    expect(taxOutcomeFulfillment(taxOutcomes.find(outcome => outcome.id === 'exclusive-funds-2024-outcome')!)).toBeNull()
    expect(taxOutcomeFulfillment(taxOutcomes.find(outcome => outcome.id === 'iof-2025-outcome')!)).toBeNull()
  })
})

describe('forecast archive', () => {
  it('keeps future claims pending and scores only numerical evidence', () => {
    expect(forecastRecords).toHaveLength(4)
    expect(forecastRecords.find(record => record.id === 'sachsida-2013-adjustment')).toMatchObject({ issued:'2013-05-04', status:'direction-consistent' })
    expect(forecastRecords.find(record => record.id === 'focus-2014-gdp-2015')?.metrics[0]).toMatchObject({ forecast:'+0,5% aproximadamente', observed:'−3,5%', error:'−4,0 p.p.' })
    expect(forecastRecords.find(record => record.id === 'sachsida-2026-recession')).toMatchObject({ status:'pending', resultSources:[] })
  })

  it('compares one frozen institutional cohort against the same official result', () => {
    expect(institutionalForecasts).toHaveLength(7)
    expect(institutionalForecasts.every(record => record.targetYear === 2025 && record.observed === 2.3)).toBe(true)
    expect(forecastError(institutionalForecasts.find(record => record.id === 'focus-2025')!)).toBeCloseTo(0.28)
    expect(summarizeInstitutionalForecasts(institutionalForecasts)).toMatchObject({ count:7, medianForecast:2.2 })
    expect(summarizeInstitutionalForecasts(institutionalForecasts).meanAbsoluteError).toBeCloseTo(0.182857, 5)
  })
})

describe('transparent recession-risk monitor', () => {
  it('never converts missing series into neutral signals', () => {
    const signals = evaluateRisk(new Map())
    expect(signals).toHaveLength(18)
    expect(summarizeRisk(signals)).toEqual({ slowdown:0, neutral:0, expansion:0, unavailable:18 })
  })

  it('classifies quarterly GDP with the rule shown in the interface', () => {
    const dataset: Dataset = { schemaVersion:1, id:'gdp-quarter-sa', retrievedAt:'2026-12-01', sourceNote:null, provenance:[], series:[{ country:'BRA', observations:[{ period:'2026-Q3', value:-0.2, status:'published' }] }] }
    expect(evaluateRisk(new Map([['gdp-quarter-sa', dataset]])).find(signal => signal.id === 'gdp')).toMatchObject({ state:'slowdown', value:-0.2, period:'2026-Q3' })
  })
})

describe('mechanical stagnation counterfactual', () => {
  it('reapplies benchmark growth to the same Brazilian base and converts only with 2021 PPP', () => {
    const dataset = (id: string, series: Dataset['series']): Dataset => ({ schemaVersion:1, id, retrievedAt:'2026-12-01', sourceNote:null, provenance:[], series })
    const observations = (base: number, end: number) => [{ period:'2002', value:base, status:'published' }, { period:'2003', value:end, status:'published' }]
    const pppSeries: Dataset['series'] = [{ country:'BRA', observations:observations(100, 150) }, ...comparableCountryIds.map(country => ({ country, observations:observations(100, 200) }))]
    const datasets = new Map<string, Dataset>([
      ['gdp-ppp', dataset('gdp-ppp', pppSeries)],
      ['gdp-ppp-world', dataset('gdp-ppp-world', [{ country:'WLD', observations:observations(100, 200) }])],
      ['gdp-real', dataset('gdp-real', [{ country:'BRA', observations:observations(1_000, 1_500) }])],
      ['gdp-per-capita', dataset('gdp-per-capita', [{ country:'BRA', observations:observations(10, 15) }])],
      ['population', dataset('population', [{ country:'BRA', observations:observations(10, 10) }])],
      ['ppp-conversion-brazil', dataset('ppp-conversion-brazil', [{ country:'BRA', observations:[{ period:'2021', value:2, status:'published' }] }])],
    ])
    const result = calculateStagnation(datasets, ['BRA', ...comparableCountryIds])
    expect(result).toMatchObject({ baseYear:2002, endYear:2003, rank:{ base:1, end:8, baseCount:8, endCount:8 } })
    expect(result.world).toMatchObject({ value:200, gapPerCapita:50, gapReaisPerCapita:100, cumulativeIntl:500, cumulativeReais:1000 })
    expect(result.world.gapPercent).toBeCloseTo(33.3333, 3)
    expect(result.peers.value).toBe(200)
  })
})

describe('citizen wallet and business profile', () => {
  it('converts observed expenses into hours with the disclosed 220-hour convention', () => {
    expect(workHours(954)).toBe(220)
    expect(workHours(219.44)).toBeCloseTo(50.60, 2)
    expect(basketItems.find(item => item.name === 'Água e esgoto')).toMatchObject({ monthly:null })
  })

  it('reconciles the published Simples brackets without calling revenue profit', () => {
    expect(businessBrackets.reduce((sum, bracket) => sum + bracket.firms, 0)).toBe(businessSummary.positiveRevenueFirms)
    expect(businessBrackets.reduce((sum, bracket) => sum + bracket.revenue, 0)).toBeCloseTo(businessSummary.revenue, 2)
    expect(businessRatios()).toMatchObject({ collectionToRevenue:expect.closeTo(8.6782, 3), lowestBracketShare:expect.closeTo(50.2303, 3) })
  })
})
