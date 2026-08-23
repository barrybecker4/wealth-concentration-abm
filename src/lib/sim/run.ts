import { buyHoldTrade } from './buyHold'
import { addEntrants } from './entrants'
import { applyAnnualFrictions } from './frictions'
import { buildSnapshot } from './snapshot'
import type { Agent, RunResult, SimParams } from './types'
import { yardSaleTrade } from './yardSale'

export function runSingleSimulation(params: SimParams, rand: () => number): RunResult {
  const agents: Agent[] = []
  for (let i = 0; i < params.numAgents; i++) {
    agents.push({ wealth: 1, cohort: 0 })
  }

  const snapshots = [buildSnapshot(agents, 0)]
  const entrantState = { price: 1 }

  for (let year = 1; year <= params.years; year++) {
    addEntrants(agents, params, year, entrantState, rand)

    const numTransactions = Math.round(params.tradesPerYear)
    for (let t = 0; t < numTransactions; t++) {
      if (agents.length < 2) break
      if (rand() < params.mechanismBlend) {
        buyHoldTrade(agents, params, rand)
      } else {
        yardSaleTrade(agents, params, rand)
      }
    }

    applyAnnualFrictions(agents, params, rand)
    snapshots.push(buildSnapshot(agents, year))
  }

  return { snapshots }
}
