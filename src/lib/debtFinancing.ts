export interface GrossFinancing {
  schemaVersion: number; sourceUrl: string; sourceSha256: string; sourceTable: string
  unit: string; coverage: string; published: string
  points: { year: number; percent: number; status: string }[]
}

/** Validate the pinned IMF transcription before displaying projected financing needs. */
export function validateGrossFinancing(value: GrossFinancing): GrossFinancing {
  if (value.schemaVersion !== 1 || !value.sourceUrl.startsWith('https://www.elibrary.imf.org/view/journals/002/2026/191/') ||
      !/^[a-f0-9]{64}$/.test(value.sourceSha256) || value.sourceTable !== 'Figure 4. Brazil: Baseline Scenario' ||
      value.unit !== 'percent of GDP' || value.coverage !== 'general government' || value.published !== '2026-07-02' ||
      value.points?.length !== 7 || value.points.some((point, index) => point.year !== 2025 + index ||
        !Number.isFinite(point.percent) || point.percent < 0 || point.percent > 100 ||
        point.status !== (index === 0 ? 'actual' : 'projection')))
    throw new Error('A projeção de necessidade bruta de financiamento está incompleta.')
  return value
}
