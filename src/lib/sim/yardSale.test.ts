import { describe, expect, it } from 'vitest'
import { mulberry32 } from './rng'
import type { Agent, SimParams } from './types'
import { totalWealth } from './wealth'
import { yardSaleTrade } from './yardSale'
import { defaultParams } from './defaults'

function makeParams(overrides: Partial<SimParams> = {}): SimParams {
  return { ...defaultParams(), ...overrides }
}

describe('yardSaleTrade', () => {
  it('conserves total wealth even with high leverage', () => {
    const agents: Agent[] = [
      { wealth: 100, cohort: 0 },
      { wealth: 1, cohort: 0 },
      { wealth: 1, cohort: 0 },
    ]
    const params = makeParams({
      wagerFraction: 1,
      creditLeverage: 5,
      creditLeverageFloor: 5,
      monetaryRegime: 0,
      richWinBias: 0,
    })
    const rand = mulberry32(1)
    const before = totalWealth(agents)
    for (let i = 0; i < 200; i++) {
      yardSaleTrade(agents, params, rand)
    }
    expect(totalWealth(agents)).toBeCloseTo(before, 8)
    expect(agents.every((a) => a.wealth >= 0)).toBe(true)
  })
})
