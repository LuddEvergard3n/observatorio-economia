import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { Dataset, Manifest } from '../../src/lib/types'

it('restores generated data on every publication without replacing static packages', () => {
  const workflow = readFileSync('.github/workflows/publish.yml', 'utf8')
  const restore = workflow.slice(workflow.indexOf('- name: Restore latest published data'), workflow.indexOf('- uses: actions/cache'))
  expect(restore).not.toContain('github.event_name')
  expect(restore).toContain('public/data/manifest.json public/data/revisions.json public/data/series')
  expect(restore).not.toContain('origin/data public/data |')
  expect(workflow).toContain('dotnet run --project collector -- --manifest-only')
  expect(workflow.indexOf('Rebuild reviewed local and debt series')).toBeGreaterThan(workflow.indexOf('Restore latest published data'))
  expect(workflow.indexOf('Rebuild reviewed local and debt series')).toBeLessThan(workflow.indexOf('Reconcile restored data with current catalog'))
})

it('published snapshot summaries match valid, unique, traceable observations', () => {
  const manifest = JSON.parse(readFileSync('public/data/manifest.json', 'utf8')) as Manifest
  let count = 0
  for (const entry of manifest.indicators) {
    if (!Object.values(entry.summaries).some(s => s.count > 0)) continue
    const data = JSON.parse(readFileSync(`public/data/series/${entry.definition.id}.json`, 'utf8')) as Dataset
    expect(data.id).toBe(entry.definition.id)
    expect(data.provenance.length).toBeGreaterThan(0)
    for (const evidence of data.provenance) {
      expect(evidence.url).toMatch(/^https:\/\//)
      expect(evidence.sha256).toMatch(/^[a-f0-9]{64}$/)
    }
    for (const series of data.series) {
      expect(manifest.countries.some(c => c.id === series.country)).toBe(true)
      expect(new Set(series.observations.map(p => p.period)).size).toBe(series.observations.length)
      const observed = series.observations.filter(p => p.value != null)
      expect(entry.summaries[series.country].count).toBe(observed.length)
      expect(entry.summaries[series.country].value).toBe(observed.at(-1)?.value ?? null)
      expect(entry.summaries[series.country].last).toBe(observed.at(-1)?.period ?? null)
      for (const point of observed) {
        expect(Number.isFinite(point.value)).toBe(true)
        expect(Number(point.period.slice(0, 4))).toBeGreaterThanOrEqual(1988)
        expect(Number(point.period.slice(0, 4))).toBeLessThanOrEqual(2026)
      }
      count += observed.length
    }
  }
  expect(count).toBe(manifest.observationCount)
})

it('keeps archived paved roads historical and excludes anomalous rail fuel years', () => {
  const roads = JSON.parse(readFileSync('public/data/series/roads-paved.json', 'utf8')) as Dataset
  const rail = JSON.parse(readFileSync('public/data/series/rail-efficiency.json', 'utf8')) as Dataset
  const brazilRoads = roads.series.find(series => series.country === 'BRA')?.observations ?? []
  const brazilRail = rail.series.find(series => series.country === 'BRA')?.observations ?? []
  expect(brazilRoads[0]?.period).toBe('1990')
  expect(brazilRoads.at(-1)?.period).toBe('2000')
  expect(brazilRail.some(point => point.period === '2006' || point.period === '2020')).toBe(false)
  expect(brazilRail.at(-1)?.period).toBe('2025')
})
