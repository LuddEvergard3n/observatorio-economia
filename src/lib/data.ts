import { useEffect, useState } from 'react'
import { isIdmiProfilePackage, type IdmiProfile } from './idmi'
import type { HistoricalPackage, EarlyTrajectories } from './historicalTrajectories'
import { validateDebtProfile, type DebtProfile } from './debtProfile'
import { validateEducationOutcomes, type EducationOutcomes } from './educationOutcomes'
import type { Dataset, Manifest, StateRegionalDataset } from './types'

const cache = new Map<string, Promise<Dataset>>()
let idmiProfiles: Promise<IdmiProfile[]> | null = null
const stateRegions = new Map<string, Promise<StateRegionalDataset>>()
let historicalTrajectories: { version: string; promise: Promise<HistoricalPackage> } | null = null
let earlyTrajectories: Promise<EarlyTrajectories> | null = null
let debtProfile: Promise<DebtProfile> | null = null
let educationOutcomes: Promise<EducationOutcomes> | null = null

/** Load the published manifest; retries always request the current deployment. */
export async function getManifest(): Promise<Manifest> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/manifest.json`, { cache: 'no-cache' })
  if (!response.ok) throw new Error('Não foi possível carregar o catálogo. Tente novamente.')
  const result = await response.json() as Manifest
  if (result.schemaVersion !== 1 || !Array.isArray(result.indicators)) throw new Error('Formato de dados incompatível.')
  return result
}

/** Memoize a dataset only within its publication version; rejected requests can be retried. */
export function getDataset(id: string, version: string): Promise<Dataset> {
  if (!/^[a-z0-9-]+$/.test(id)) return Promise.reject(new Error('Indicador inválido.'))
  const key = `${version}/${id}`
  if (!cache.has(key)) cache.set(key, fetch(`${import.meta.env.BASE_URL}data/series/${id}.json?v=${encodeURIComponent(version)}`)
    .then(async response => {
      if (!response.ok) throw new Error('A série está temporariamente indisponível.')
      const data = await response.json() as Dataset
      if (data.schemaVersion !== 1 || data.id !== id || !Array.isArray(data.series)) throw new Error('Série com formato incompatível.')
      return data
    }).catch(error => { cache.delete(key); throw error }))
  return cache.get(key)!
}

/** Load the independently versioned WDI comparison snapshot without changing the main catalog. */
export function getHistoricalTrajectories(version: string): Promise<HistoricalPackage> {
  if (historicalTrajectories?.version !== version) historicalTrajectories = { version, promise: fetch(`${import.meta.env.BASE_URL}data/trajectories-gdp-ppp.json?v=${encodeURIComponent(version)}`)
    .then(async response => {
      if (!response.ok) throw new Error('A comparação histórica está temporariamente indisponível.')
      return await response.json() as HistoricalPackage
    }).catch(error => { historicalTrajectories = null; throw error }) }
  return historicalTrajectories.promise
}

/** Load the separate Maddison snapshot for years before the WDI comparison. */
export function getEarlyTrajectories(): Promise<EarlyTrajectories> {
  if (!earlyTrajectories) earlyTrajectories = fetch(`${import.meta.env.BASE_URL}data/trajectories-before-1990.json`)
    .then(async response => {
      if (!response.ok) throw new Error('A série histórica anterior a 1990 está indisponível.')
      return await response.json() as EarlyTrajectories
    }).catch(error => { earlyTrajectories = null; throw error })
  return earlyTrajectories
}

/** Load the pinned Treasury annex without mixing its reference month with current series. */
export function getDebtProfile(): Promise<DebtProfile> {
  if (!debtProfile) debtProfile = fetch(`${import.meta.env.BASE_URL}data/debt-profile-2026-10.json`)
    .then(async response => {
      if (!response.ok) throw new Error('O perfil da dívida está temporariamente indisponível.')
      return validateDebtProfile(await response.json() as DebtProfile)
    }).catch(error => { debtProfile = null; throw error })
  return debtProfile
}

/** Load source-pinned Saeb and completion data for the education module. */
export function getEducationOutcomes(): Promise<EducationOutcomes> {
  if (!educationOutcomes) educationOutcomes = fetch(`${import.meta.env.BASE_URL}data/education-outcomes.json`)
    .then(async response => {
      if (!response.ok) throw new Error('Os resultados educacionais estão temporariamente indisponíveis.')
      return validateEducationOutcomes(await response.json() as EducationOutcomes)
    }).catch(error => { educationOutcomes = null; throw error })
  return educationOutcomes
}

/** Load the frozen, versioned 2023 IDMI profile package; it is separate from the hourly collector. */
export function getIdmiProfiles(): Promise<IdmiProfile[]> {
  if (!idmiProfiles) idmiProfiles = fetch(`${import.meta.env.BASE_URL}data/idmi-2023-profiles.json`)
    .then(async response => {
      if (!response.ok) throw new Error('O pacote IDMI 2023 não está disponível.')
      const data: unknown = await response.json()
      if (!isIdmiProfilePackage(data)) throw new Error('O pacote IDMI 2023 tem formato incompatível.')
      return data
    }).catch(error => { idmiProfiles = null; throw error })
  return idmiProfiles
}

/** Ignore late responses when the selected series changes or the page unmounts. */
export function useDataset(id: string, version: string, enabled = true) {
  const [state, setState] = useState<{ data: Dataset | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: enabled })
  useEffect(() => {
    let active = true
    setState({ data: null, error: null, loading: enabled })
    if (enabled) getDataset(id, version).then(data => { if (active) setState({ data, error: null, loading: false }) })
      .catch(error => { if (active) setState({ data: null, error: String(error.message), loading: false }) })
    return () => { active = false }
  }, [id, version, enabled])
  return state
}

/** Load the independently versioned state package and reject partial or malformed publications. */
export function getStateRegions(version: string): Promise<StateRegionalDataset> {
  if (!stateRegions.has(version)) stateRegions.set(version, fetch(`${import.meta.env.BASE_URL}data/regions/states.json?v=${encodeURIComponent(version)}`)
    .then(async response => {
      if (!response.ok) throw new Error('O pacote estadual está temporariamente indisponível.')
      const data = await response.json() as StateRegionalDataset
      if (data.schemaVersion !== 1 || data.states?.length !== 27 || !Array.isArray(data.metrics) || data.metrics.some(metric => metric.series?.length !== 27))
        throw new Error('O pacote estadual está incompleto ou incompatível.')
      return data
    }).catch(error => { stateRegions.delete(version); throw error }))
  return stateRegions.get(version)!
}

/** Keep late regional responses from replacing state after the page is closed. */
export function useStateRegions(version: string) {
  const [state, setState] = useState<{ data: StateRegionalDataset | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true })
  useEffect(() => {
    let active = true
    setState({ data: null, error: null, loading: true })
    getStateRegions(version).then(data => { if (active) setState({ data, error: null, loading: false }) })
      .catch(error => { if (active) setState({ data: null, error: String(error.message), loading: false }) })
    return () => { active = false }
  }, [version])
  return state
}
