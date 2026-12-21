export interface WorkRecord {
  id: string; name: string; state: string; status: string; agency: string
  plannedStart: string | null; plannedEnd: string | null; plannedInvestment: number | null
  physicalRecords: number; physicalPercent: number | null; commitmentRecords: number
  committed: number | null; paid: number | null
}
export interface WorksIndex {
  schemaVersion: number; sourceDate: string; generatedAt: string; sourceUrl: string
  sourceProjectCount: number; workCount: number; invalidPhysicalRecords: number; states: Record<string, number>
}

/** Check registry coverage and IDs before presenting individual project records. */
export function validateWorksIndex(value: WorksIndex): WorksIndex {
  if (value.schemaVersion !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(value.sourceDate) ||
      !value.sourceUrl.startsWith('https://api-publica.obrasgov.gestao.gov.br/') ||
      Object.keys(value.states ?? {}).filter(state => state !== 'NI').length !== 27 ||
      Object.values(value.states).reduce((sum, count) => sum + count, 0) !== value.workCount ||
      value.workCount < 100_000 || value.sourceProjectCount < value.workCount || value.invalidPhysicalRecords < 0)
    throw new Error('O inventário de obras está incompleto.')
  return value
}

/** Reject mixed-state or malformed shards before display. */
export function validateWorksState(value: WorkRecord[], state: string, expected: number): WorkRecord[] {
  if (!Array.isArray(value) || value.length !== expected || value.some(work =>
    work.state !== state || !work.id || work.physicalRecords < 0 || work.commitmentRecords < 0 ||
    (work.physicalPercent !== null && (!Number.isFinite(work.physicalPercent) || work.physicalPercent < 0 || work.physicalPercent > 100))))
    throw new Error('Os registros desta UF estão incompletos.')
  return value
}
