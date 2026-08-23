import { describe, expect, it } from 'vitest'
import type { Agent } from './types'
import { meanWealth, medianWealth, redistributeEqually, totalWealth, transferWealth } from './wealth'

function agents(...wealths: number[]): Agent[] {
  return wealths.map((wealth) => ({ wealth, cohort: 0 }))
}

describe('meanWealth / medianWealth', () => {
  it('computes mean', () => {
    expect(meanWealth(agents(1, 2, 3))).toBeCloseTo(2)
  })

  it('computes median for odd and even counts', () => {
    expect(medianWealth(agents(1, 2, 100))).toBe(2)
    expect(medianWealth(agents(1, 2, 3, 100))).toBeCloseTo(2.5)
  })

  it('returns 0 for empty', () => {
    expect(meanWealth([])).toBe(0)
    expect(medianWealth([])).toBe(0)
  })
})

describe('transferWealth', () => {
  it('conserves total wealth', () => {
    const [a, b] = agents(10, 3)
    transferWealth(a, b, 5)
    expect(totalWealth([a, b])).toBeCloseTo(13)
    expect(b.wealth).toBe(0)
    expect(a.wealth).toBe(13)
  })

  it('does not transfer more than loser has', () => {
    const [a, b] = agents(1, 2)
    transferWealth(a, b, 100)
    expect(b.wealth).toBe(0)
    expect(a.wealth).toBe(3)
  })
})

describe('redistributeEqually', () => {
  it('conserves total wealth', () => {
    const group = agents(10, 0, 0)
    const before = totalWealth(group)
    redistributeEqually(group, (a) => a.wealth * 0.5)
    expect(totalWealth(group)).toBeCloseTo(before)
    expect(group.every((a) => Math.abs(a.wealth - 5) < 1e-9 || a.wealth > 0)).toBe(true)
  })
})
