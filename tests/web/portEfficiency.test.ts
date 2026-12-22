import { expect, it } from 'vitest'
import snapshot from '../../public/data/port-efficiency.json'
import { validatePortEfficiency } from '../../src/lib/portEfficiency'

it('preserves the CPPI port scope and missing 2025 value', () => {
  const data = validatePortEfficiency(snapshot)
  expect(data.ports).toHaveLength(15)
  expect(data.ports.filter(port => port.scores[5] !== null)).toHaveLength(14)
  expect(data.ports.find(port => port.locode === 'BRVIX')?.scores[5]).toBeNull()
  expect(data.ports.find(port => port.locode === 'BRSSZ')?.rank2025).toBe(358)
  expect(() => validatePortEfficiency({ ...data, ports: data.ports.slice(1) })).toThrow()
})
