export type PortScore = { name: string; locode: string; scores: (number | null)[]; rank2025: number | null; calls2025: number | null }
export type PortEfficiencySnapshot = { schemaVersion: number; sourceUrl: string; sourceSha256: string; years: number[]; ports: PortScore[] }

/** Reject malformed or incomplete CPPI snapshots before presenting them as source data. */
export function validatePortEfficiency(value: unknown): PortEfficiencySnapshot {
  const data = value as PortEfficiencySnapshot
  if (data?.schemaVersion !== 1 || !data.sourceUrl?.startsWith('https://openknowledge.worldbank.org/') ||
    !/^[a-f0-9]{64}$/.test(data.sourceSha256) || JSON.stringify(data.years) !== '[2020,2021,2022,2023,2024,2025]' ||
    !Array.isArray(data.ports) || data.ports.length !== 15) throw new Error('Invalid CPPI snapshot.')
  const codes = new Set<string>()
  for (const port of data.ports) {
    if (!port.name || !/^BR[A-Z0-9]{3}$/.test(port.locode) || codes.has(port.locode) ||
      !Array.isArray(port.scores) || port.scores.length !== 6 ||
      port.scores.some(score => score !== null && (typeof score !== 'number' || !Number.isFinite(score))) ||
      (port.rank2025 !== null && (!Number.isInteger(port.rank2025) || port.rank2025 < 1)) ||
      (port.calls2025 !== null && (!Number.isInteger(port.calls2025) || port.calls2025 < 1))) throw new Error('Invalid CPPI port.')
    codes.add(port.locode)
  }
  if (data.ports.filter(port => port.scores[5] !== null).length !== 14 ||
      data.ports.find(port => port.locode === 'BRVIX')?.scores[5] !== null) throw new Error('Invalid CPPI coverage.')
  return data
}
