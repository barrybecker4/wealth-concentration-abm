import { describe, expect, it } from 'vitest'
import { effectiveHolders, gini, percentile, topShare } from './metrics'

describe('gini', () => {
  it('returns 0 for equal wealth', () => {
    expect(gini([1, 1, 1, 1])).toBeCloseTo(0)
  })

  it('returns 0 for empty or zero total', () => {
    expect(gini([])).toBe(0)
    expect(gini([0, 0, 0])).toBe(0)
  })

  it('is higher when wealth is more concentrated', () => {
    const equal = gini([1, 1, 1, 1])
    const unequal = gini([0.01, 0.01, 0.01, 10])
    expect(unequal).toBeGreaterThan(equal)
    expect(unequal).toBeLessThanOrEqual(1)
  })
})

describe('topShare', () => {
  it('returns 1 when one agent holds everything', () => {
    expect(topShare([0, 0, 0, 10], 0.25)).toBeCloseTo(1)
  })

  it('returns ~0.25 for equal wealth and top 25%', () => {
    expect(topShare([1, 1, 1, 1], 0.25)).toBeCloseTo(0.25)
  })
})

describe('effectiveHolders', () => {
  it('equals n when wealth is equal', () => {
    expect(effectiveHolders([1, 1, 1, 1])).toBeCloseTo(4)
  })

  it('approaches 1 when one agent holds almost all', () => {
    expect(effectiveHolders([0.001, 0.001, 0.001, 100])).toBeCloseTo(1, 0)
  })
})

describe('percentile', () => {
  it('returns 0 for empty array', () => {
    expect(percentile([], 50)).toBe(0)
  })

  it('returns the only value for a singleton', () => {
    expect(percentile([7], 50)).toBe(7)
  })

  it('returns extremes at 0 and 100', () => {
    expect(percentile([1, 2, 3, 4, 5], 0)).toBe(1)
    expect(percentile([1, 2, 3, 4, 5], 100)).toBe(5)
  })
})
