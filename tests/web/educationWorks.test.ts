import { describe, expect, it } from 'vitest'
import outcomes from '../../public/data/education-outcomes.json'
import { validateEducationOutcomes } from '../../src/lib/educationOutcomes'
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
})
