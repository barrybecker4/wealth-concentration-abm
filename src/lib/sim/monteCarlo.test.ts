import { describe, expect, it } from 'vitest'
import { defaultParams } from './defaults'
import { runMonteCarlo } from './monteCarlo'

describe('runMonteCarlo', () => {
  it('returns empty bands when monteCarloRuns < 1', () => {
    const result = runMonteCarlo({ ...defaultParams(), monteCarloRuns: 0 })
    expect(result.years).toEqual([])
    expect(result.runs).toEqual([])
    expect(result.gini.p50).toEqual([])
  })

  it('aligns band lengths with years and orders percentiles', () => {
    const params = {
      ...defaultParams(),
      numAgents: 15,
      years: 4,
      tradesPerYear: 30,
      entrantsPerYear: 1,
      monteCarloRuns: 5,
      seed: 11,
    }
    const result = runMonteCarlo(params)
    expect(result.years).toHaveLength(5) // 0..4
    expect(result.gini.p10).toHaveLength(5)
    expect(result.gini.p50).toHaveLength(5)
    expect(result.gini.p90).toHaveLength(5)
    expect(result.runs).toHaveLength(5)

    for (let i = 0; i < result.years.length; i++) {
      expect(result.gini.p10[i]).toBeLessThanOrEqual(result.gini.p50[i])
      expect(result.gini.p50[i]).toBeLessThanOrEqual(result.gini.p90[i])
      expect(result.top1.p10[i]).toBeLessThanOrEqual(result.top1.p50[i])
      expect(result.top1.p50[i]).toBeLessThanOrEqual(result.top1.p90[i])
    }
  })
})
