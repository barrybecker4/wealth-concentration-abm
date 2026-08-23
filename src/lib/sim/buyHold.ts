import type { Agent, SimParams } from './types'
import { meanWealth } from './wealth'

/** Preferential-attachment index: probability ∝ wealth^exponent. */
export function weightedPick(agents: Agent[], exponent: number, rand: () => number): number {
  const weights = agents.map((a) => Math.pow(Math.max(a.wealth, 1e-9), exponent))
  const wSum = weights.reduce((a, b) => a + b, 0)
  let r = rand() * wSum
  for (let k = 0; k < weights.length; k++) {
    r -= weights[k]
    if (r <= 0) return k
  }
  return weights.length - 1
}

/**
 * Buy-and-hold: buyer chosen with preferential attachment acquires a unit
 * diffusely sourced from the rest of the market. Total wealth is conserved.
 */
export function buyHoldTrade(agents: Agent[], params: SimParams, rand: () => number): void {
  const buyerIdx = weightedPick(agents, params.preferentialAttachment, rand)
  const mean = meanWealth(agents)
  let unit = params.buyHoldUnitFraction * mean
  const totalOther = agents.reduce((sum, a, idx) => (idx === buyerIdx ? sum : sum + a.wealth), 0)
  if (totalOther <= 0) return

  // Cap acquisition so sellers cannot be drained past zero in aggregate.
  unit = Math.min(unit, totalOther)

  for (let k = 0; k < agents.length; k++) {
    if (k === buyerIdx) continue
    const share = agents[k].wealth / totalOther
    agents[k].wealth -= unit * share
  }
  agents[buyerIdx].wealth += unit
}
