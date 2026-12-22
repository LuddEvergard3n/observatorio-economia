import { describe, expect, it } from 'vitest'
import outcomes from '../../public/data/education-outcomes.json'
import inputs from '../../public/data/education-inputs.json'
import worksIndex from '../../public/data/works-index.json'
import districtWorks from '../../public/data/works/DF.json'
import { validateEducationOutcomes } from '../../src/lib/educationOutcomes'
import { validateEducationInputs } from '../../src/lib/educationInputs'
import { validateWorksIndex, validateWorksState } from '../../src/lib/worksInventory'

describe('education and works source packages', () => {
  it('keeps Saeb learning and UIS completion in their own years and sources', () => {
    const data = validateEducationOutcomes(outcomes)
    expect(data.stages.map(stage => stage.points.at(-1)?.year)).toEqual([2025, 2025, 2025])
    expect(data.upperSecondaryCompletion.at(-1)).toEqual({ year: 2023, percent: 73.7 })
    expect(data.stages[2].points.at(-1)?.mathematics).toBeGreaterThan(200)
  })

  it('rejects incomplete state shards and missing registry coverage', () => {
    expect(() => validateWorksIndex({ schemaVersion: 1, sourceDate: '2026-12-16', generatedAt: '',
      sourceUrl: 'https://api-publica.obrasgov.gestao.gov.br/obras/docs', sourceProjectCount: 10,
      workCount: 10, invalidPhysicalRecords: 0, states: { SP: 10 } })).toThrow()
    expect(() => validateWorksState([], 'SP', 1)).toThrow()
  })

  it('keeps 2025 dropout distinct from spending ending in 2021', () => {
    const data = validateEducationInputs(inputs)
    expect(data.dropoutYear).toBe(2025)
    expect(data.spending.at(-1)?.year).toBe(2021)
    expect(data.upperSecondaryDropout).toBeGreaterThan(data.earlyPrimaryDropout)
    expect(() => validateEducationInputs({ ...data, spending:data.spending.slice(1) })).toThrow()
  })

  it('links reported contracts to a project while suppressing negative contract values', () => {
    const index = validateWorksIndex(worksIndex)
    const rows = validateWorksState(districtWorks, 'DF', index.states.DF, index.schemaVersion)
    expect(index.contractCount).toBeGreaterThan(0)
    expect(index.invalidContractValues).toBe(2)
    expect(rows.some(work => work.contracts?.length)).toBe(true)
    expect(rows.flatMap(work => work.contracts ?? []).every(contract => contract.globalValue === null || contract.globalValue >= 0)).toBe(true)
  })
})
