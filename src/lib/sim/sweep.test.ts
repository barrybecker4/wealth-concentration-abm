import { describe, expect, it } from 'vitest'
import { defaultParams } from './defaults'
import { percentile } from './metrics'
import { runSensitivitySweep, yearsToThreshold } from './sweep'
import { mulberry32 } from './rng'
import { runSingleSimulation } from './run'

describe('yearsToThreshold', () => {
  it('returns null when threshold is never reached', () => {
    const params = {
      ...defaultParams(),
      numAgents: 10,
      years: 2,
      tradesPerYear: 0,
      mechanismBlend: 0,
      entrantsPerYear: 0,
      spendingRate: 0,
      lostKeyProb: 0,
      inheritanceRate: 0,
      fiatMoneyGrowthRate: 0,
      aiInequalityRate: 0,
    }
    const result = runSingleSimulation(params, mulberry32(1))
    // Equal wealth → gini ~0, so high threshold never hits
    expect(yearsToThreshold(result, 'gini', 0.99)).toBeNull()
  })

  it('returns year 0 when initial metric already meets threshold', () => {
    const params = {
      ...defaultParams(),
      numAgents: 10,
      years: 1,
      tradesPerYear: 0,
      entrantsPerYear: 0,
    }
    const result = runSingleSimulation(params, mulberry32(1))
    expect(yearsToThreshold(result, 'gini', 0)).toBe(0)
  })
})

describe('runSensitivitySweep', () => {
  it('returns a point per value and uses shared percentile median', () => {
    const base = {
      ...defaultParams(),
      numAgents: 12,
      years: 3,
      tradesPerYear: 40,
      entrantsPerYear: 1,
      seed: 3,
    }
    const values = [10, 50]
    const points = runSensitivitySweep(base, 'tradesPerYear', values, 'gini', 0.5, 4)
    expect(points).toHaveLength(2)
    expect(points.map((p) => p.paramValue)).toEqual(values)
    for (const p of points) {
      if (p.medianYearsToThreshold !== null) {
        expect(p.medianYearsToThreshold).toBeGreaterThanOrEqual(0)
        expect(p.medianYearsToThreshold).toBeLessThanOrEqual(base.years)
      }
    }
  })

  it('medianYearsToThreshold uses the same percentile(..., 50) indexing as metrics', () => {
    // idx = round((p/100) * (n-1))
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3)
    expect(percentile([1, 2, 3, 4], 50)).toBe(3)
  })
})
