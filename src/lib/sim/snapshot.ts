import type { Agent, YearSnapshot } from './types'
import { effectiveHolders, gini, topShare } from './metrics'

export function buildSnapshot(agents: Agent[], year: number): YearSnapshot {
  const wealths = agents.map((a) => a.wealth)
  const cohortTotals: Record<number, number> = {}
  let total = 0
  for (const a of agents) {
    total += a.wealth
    cohortTotals[a.cohort] = (cohortTotals[a.cohort] || 0) + a.wealth
  }
  const cohortShares: Record<number, number> = {}
  for (const c in cohortTotals) {
    cohortShares[Number(c)] = total > 0 ? cohortTotals[c] / total : 0
  }
  return {
    year,
    gini: gini(wealths),
    top1Share: topShare(wealths, 0.01),
    top10Share: topShare(wealths, 0.1),
    effectiveHolders: effectiveHolders(wealths),
    cohortShares,
  }
}
