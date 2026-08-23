import { describe, expect, it } from 'vitest'
import { defaultParams } from './defaults'
import { runMonteCarlo } from './monteCarlo'

describe('runMonteCarlo', () => {
  it('returns empty bands when monteCarloRuns < 1', async () => {
    const result = await runMonteCarlo({ ...defaultParams(), monteCarloRuns: 0 })
    expect(result.years).toEqual([])
    expect(result.runs).toEqual([])
    expect(result.gini.p50).toEqual([])
  })

  it('aligns band lengths with years and orders percentiles', async () => {
    const params = {
      ...defaultParams(),
      numAgents: 15,
      years: 4,
      tradesPerYear: 30,
      entrantsPerYear: 1,
      monteCarloRuns: 5,
      seed: 11,
    }
    const result = await runMonteCarlo(params)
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

  it('reports monotonic progress ending at 1', async () => {
    const fracs: number[] = []
    await runMonteCarlo(
      {
        ...defaultParams(),
        numAgents: 10,
        years: 2,
        tradesPerYear: 20,
        entrantsPerYear: 0,
        monteCarloRuns: 4,
        seed: 2,
      },
      { onProgress: (frac) => fracs.push(frac) }
    )
    expect(fracs).toEqual([0.25, 0.5, 0.75, 1])
    for (let i = 1; i < fracs.length; i++) {
      expect(fracs[i]).toBeGreaterThan(fracs[i - 1])
    }
  })

  it('rejects with AbortError when signal aborts mid-run', async () => {
    const ac = new AbortController()
    const promise = runMonteCarlo(
      {
        ...defaultParams(),
        numAgents: 10,
        years: 2,
        tradesPerYear: 20,
        entrantsPerYear: 0,
        monteCarloRuns: 8,
        seed: 5,
      },
      {
        signal: ac.signal,
        onProgress: () => {
          ac.abort()
        },
      }
    )
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })
  })
})
