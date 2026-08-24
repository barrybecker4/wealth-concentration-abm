import { describe, expect, it } from 'vitest'
import { defaultParams } from './defaults'
import { applyAnnualFrictions } from './frictions'
import { mulberry32 } from './rng'
import { runSingleSimulation } from './run'
import type { Agent } from './types'
import { meanWealth, totalWealth } from './wealth'

function agents(...wealths: number[]): Agent[] {
  return wealths.map((wealth) => ({ wealth, cohort: 0 }))
}

/** Isolate redistribution tax from other annual frictions. */
function taxOnlyParams(taxRate: number, thresholdMult: number) {
  return {
    ...defaultParams(),
    spendingRate: 0,
    lostKeyProb: 0,
    inheritanceRate: 0,
    fiatMoneyGrowthRate: 0,
    aiInequalityRate: 0,
    redistributionTaxRate: taxRate,
    redistributionThresholdMult: thresholdMult,
  }
}

describe('applyRedistributionTax (via applyAnnualFrictions)', () => {
  it('is a no-op when tax rate is 0 regardless of threshold', () => {
    const group = agents(1, 1, 1, 1, 10)
    const before = group.map((a) => a.wealth)
    applyAnnualFrictions(group, taxOnlyParams(0, 1), () => 0.5)
    expect(group.map((a) => a.wealth)).toEqual(before)
  })

  it('skims only wealth above threshold and redistributes equally', () => {
    const group = agents(1, 1, 1, 1, 10)
    // mean = 2.8; threshold = 3×mean = 8.4; excess on rich = 1.6; 100% tax → pool 1.6
    applyAnnualFrictions(group, taxOnlyParams(1, 3), () => 0.5)
    expect(totalWealth(group)).toBeCloseTo(14)
    expect(group[4].wealth).toBeCloseTo(8.4 + 1.6 / 5) // keeps threshold + equal share
    expect(group[0].wealth).toBeCloseTo(1 + 1.6 / 5)
  })

  it('lower threshold taxes more (stronger equalization) than higher threshold', () => {
    const low = agents(1, 1, 1, 1, 10)
    const high = agents(1, 1, 1, 1, 10)
    applyAnnualFrictions(low, taxOnlyParams(0.5, 1), () => 0.5)
    applyAnnualFrictions(high, taxOnlyParams(0.5, 3), () => 0.5)
    const spread = (g: Agent[]) => Math.max(...g.map((a) => a.wealth)) - Math.min(...g.map((a) => a.wealth))
    expect(spread(low)).toBeLessThan(spread(high))
    expect(meanWealth(low)).toBeCloseTo(meanWealth(high))
  })

  it('higher tax rate compresses inequality more in a full simulation', () => {
    const base = {
      ...defaultParams(),
      years: 20,
      spendingRate: 0,
      inheritanceRate: 0,
      lostKeyProb: 0,
      redistributionThresholdMult: 1.5,
    }
    const none = runSingleSimulation({ ...base, redistributionTaxRate: 0 }, mulberry32(42))
    const taxed = runSingleSimulation({ ...base, redistributionTaxRate: 0.25 }, mulberry32(42))
    const giniNone = none.snapshots[none.snapshots.length - 1].gini
    const giniTaxed = taxed.snapshots[taxed.snapshots.length - 1].gini
    expect(giniTaxed).toBeLessThan(giniNone - 0.05)
  })
})
