import { describe, expect, it } from 'vitest'
import { buyHoldTrade } from './buyHold'
import { defaultParams } from './defaults'
import { mulberry32 } from './rng'
import type { Agent, SimParams } from './types'
import { totalWealth } from './wealth'

function makeParams(overrides: Partial<SimParams> = {}): SimParams {
  return { ...defaultParams(), ...overrides }
}

describe('buyHoldTrade', () => {
  it('conserves total wealth when unit exceeds other agents combined', () => {
    const agents: Agent[] = [
      { wealth: 100, cohort: 0 },
      { wealth: 0.5, cohort: 0 },
      { wealth: 0.5, cohort: 0 },
    ]
    const params = makeParams({
      buyHoldUnitFraction: 10, // huge relative to mean → would create wealth without clamp
      preferentialAttachment: 2,
    })
    const rand = mulberry32(99)
    const before = totalWealth(agents)
    for (let i = 0; i < 50; i++) {
      buyHoldTrade(agents, params, rand)
    }
    expect(totalWealth(agents)).toBeCloseTo(before, 8)
    expect(agents.every((a) => a.wealth >= -1e-12)).toBe(true)
  })
})
