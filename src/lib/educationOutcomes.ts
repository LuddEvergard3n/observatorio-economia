export interface EducationPoint { year: number; mathematics: number; portuguese: number; ideb: number | null }
export interface EducationStage { id: string; points: EducationPoint[] }
export interface EducationOutcomes {
  schemaVersion: number; generatedAt: string; inepUrl: string; inepSha256: string
  unescoUrl: string; unescoSha256: string; stages: EducationStage[]
  upperSecondaryCompletion: { year: number; percent: number }[]
}

/** Reject incomplete or untraceable education packages before rendering outcomes. */
export function validateEducationOutcomes(value: EducationOutcomes): EducationOutcomes {
  const ids = ['early-primary', 'late-primary', 'upper-secondary']
  if (value.schemaVersion !== 1 || !value.inepUrl.startsWith('https://download.inep.gov.br/') ||
      !value.unescoUrl.startsWith('https://download.uis.unesco.org/') ||
      !/^[a-f0-9]{64}$/.test(value.inepSha256) || !/^[a-f0-9]{64}$/.test(value.unescoSha256) ||
      value.stages?.length !== 3 || ids.some(id => value.stages.filter(stage => stage.id === id).length !== 1) ||
      value.stages.some(stage => stage.points.length !== 11 || stage.points.some(point =>
        !Number.isInteger(point.year) || !Number.isFinite(point.mathematics) || !Number.isFinite(point.portuguese) ||
        (point.ideb !== null && (!Number.isFinite(point.ideb) || point.ideb < 0 || point.ideb > 10)))) ||
      value.upperSecondaryCompletion?.length !== 11 || value.upperSecondaryCompletion.some(point =>
        !Number.isInteger(point.year) || !Number.isFinite(point.percent) || point.percent < 0 || point.percent > 100))
    throw new Error('O pacote de educação está incompleto ou sem fonte verificável.')
  return value
}
