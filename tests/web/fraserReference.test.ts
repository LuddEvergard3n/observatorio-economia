import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { Dataset, Indicator } from '../../src/lib/types'

it('publishes only the sourced 2024 Fraser reference for Brazil', () => {
  const catalog = JSON.parse(readFileSync('catalog/catalog.json', 'utf8')) as { indicators: Indicator[] }
  const definition = catalog.indicators.find(indicator => indicator.id === 'fraser')
  expect(definition?.provider).toBe('local')
  expect(definition?.sourceUrl).toBe('https://www.efotw.org/countries/brazil/')
  const data = JSON.parse(readFileSync('public/data/series/fraser.json', 'utf8')) as Dataset
  expect(data.series).toEqual([{ country: 'BRA', observations: [{ period: '2024', value: 6.64, status: 'published' }] }])
  expect(data.provenance[0].sha256).toBe('43098b2498d70eb1326f79866cb1e0b2089f6dbac297e51e25b126e5390eacff')
})
