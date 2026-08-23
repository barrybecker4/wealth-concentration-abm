import { describe, expect, it } from 'vitest'
import { defaultParams } from './defaults'
import { mulberry32 } from './rng'
import { runSingleSimulation } from './run'

describe('runSingleSimulation', () => {
  it('is deterministic for a given seed stream', () => {
    const params = {
      ...defaultParams(),
      numAgents: 20,
      years: 3,
      tradesPerYear: 50,
      entrantsPerYear: 2,
      monteCarloRuns: 1,
    }
    const a = runSingleSimulation(params, mulberry32(42))
    const b = runSingleSimulation(params, mulberry32(42))
    expect(a.snapshots).toEqual(b.snapshots)
  })

  it('records year-0 snapshot with equal initial wealth', () => {
    const params = { ...defaultParams(), numAgents: 10, years: 0, tradesPerYear: 0, entrantsPerYear: 0 }
    const result = runSingleSimulation(params, mulberry32(1))
    expect(result.snapshots).toHaveLength(1)
    expect(result.snapshots[0].year).toBe(0)
    expect(result.snapshots[0].gini).toBeCloseTo(0)
    expect(result.snapshots[0].cohortShares[0]).toBeCloseTo(1)
  })

  it('produces one snapshot per year including year 0', () => {
    const params = { ...defaultParams(), numAgents: 10, years: 5, tradesPerYear: 20, entrantsPerYear: 1 }
    const result = runSingleSimulation(params, mulberry32(7))
    expect(result.snapshots.map((s) => s.year)).toEqual([0, 1, 2, 3, 4, 5])
  })
})
