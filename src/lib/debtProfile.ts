export interface DebtSlice { id: string; billion: number }
export interface DebtProfile {
  schemaVersion: number
  period: string
  generatedAt: string
  sourceUrl: string
  annexUrl: string
  sourceSha256: string
  totalBillion: number
  internalBillion: number
  externalBillion: number
  indexers: DebtSlice[]
  maturities: { upTo12Billion: number; upTo24Billion: number; upTo36Billion: number }
  averageMaturityYears: number
  averageCost12mPercent: number
  issuanceCost12mPercent: number
  holders: DebtSlice[]
  liquidityReserveBillion: number
  liquidityMonths: number
}

/** Reject incomplete or inconsistent official annex snapshots before presenting financial totals. */
export function validateDebtProfile(input: unknown): DebtProfile {
  if (!input || typeof input !== 'object') throw new Error('Pacote da dívida incompatível.')
  const value = input as DebtProfile
  if (value.schemaVersion !== 1 || value.period !== '2026-10' ||
      !/^https:\/\/www\.tesourotransparente\.gov\.br\//.test(value.sourceUrl) ||
      !/^https:\/\/thot-arquivos\.tesouro\.gov\.br\//.test(value.annexUrl) ||
      !/^[a-f0-9]{64}$/.test(value.sourceSha256)) throw new Error('Pacote da dívida incompatível ou sem fonte verificável.')
  const positive = (number: number) => Number.isFinite(number) && number > 0
  const slices = (items: DebtSlice[], ids: string[]) => Array.isArray(items) && items.length === ids.length &&
    ids.every((id, index) => items[index]?.id === id && Number.isFinite(items[index].billion) && items[index].billion >= 0)
  if (!positive(value.totalBillion) || !positive(value.internalBillion) || !positive(value.externalBillion) ||
      !slices(value.indexers, ['fixed', 'inflation', 'floating', 'exchange', 'other']) ||
      !slices(value.holders, ['financial', 'funds', 'pension', 'foreign', 'direct', 'government', 'insurers', 'other']) ||
      !positive(value.averageMaturityYears) || !positive(value.averageCost12mPercent) ||
      !positive(value.issuanceCost12mPercent) || !positive(value.liquidityReserveBillion) ||
      !positive(value.liquidityMonths) ||
      !value.maturities ||
      Math.abs(value.totalBillion - value.internalBillion - value.externalBillion) > 0.05 ||
      Math.abs(value.totalBillion - value.indexers.reduce((sum, item) => sum + item.billion, 0)) > 0.05 ||
      Math.abs(value.internalBillion - value.holders.reduce((sum, item) => sum + item.billion, 0)) > 0.05 ||
      !positive(value.maturities.upTo12Billion) ||
      value.maturities.upTo12Billion > value.maturities.upTo24Billion ||
      value.maturities.upTo24Billion > value.maturities.upTo36Billion ||
      value.maturities.upTo36Billion > value.totalBillion)
    throw new Error('Pacote da dívida contém valores incompletos ou não reconciliados.')
  return value
}
