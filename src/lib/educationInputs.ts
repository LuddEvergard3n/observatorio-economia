export interface EducationInputs {
  schemaVersion: number; generatedAt: string; dropoutUrl: string; dropoutSha256: string
  spendingUrl: string; spendingSha256: string; dropoutYear: number
  earlyPrimaryDropout: number; latePrimaryDropout: number; upperSecondaryDropout: number
  spending: { year: number; basic: number; earlyPrimary: number; latePrimary: number; upperSecondary: number }[]
}

/** Reject incomplete Inep education inputs and mismatched reference years. */
export function validateEducationInputs(value: EducationInputs): EducationInputs {
  if (value.schemaVersion !== 1 || value.dropoutYear !== 2025 ||
      !value.dropoutUrl.startsWith('https://download.inep.gov.br/') ||
      !value.spendingUrl.startsWith('https://download.inep.gov.br/') ||
      !/^[a-f0-9]{64}$/.test(value.dropoutSha256) || !/^[a-f0-9]{64}$/.test(value.spendingSha256) ||
      [value.earlyPrimaryDropout, value.latePrimaryDropout, value.upperSecondaryDropout].some(rate => !Number.isFinite(rate) || rate < 0 || rate > 100) ||
      value.spending?.length !== 22 || value.spending.some((point, index) => point.year !== 2000 + index ||
        [point.basic, point.earlyPrimary, point.latePrimary, point.upperSecondary].some(amount => !Number.isFinite(amount) || amount < 0)))
    throw new Error('Os dados de abandono e gasto por aluno estão incompletos.')
  return value
}
