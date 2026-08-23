import type { Agent } from './types'

export function totalWealth(agents: Agent[]): number {
  return agents.reduce((sum, a) => sum + a.wealth, 0)
}

export function meanWealth(agents: Agent[]): number {
  if (agents.length === 0) return 0
  return totalWealth(agents) / agents.length
}

/** Median of agent wealth; average of the two middle values when n is even. */
export function medianWealth(agents: Agent[]): number {
  const n = agents.length
  if (n === 0) return 0
  const sorted = agents.map((a) => a.wealth).sort((a, b) => a - b)
  const mid = Math.floor(n / 2)
  if (n % 2 === 1) return sorted[mid]
  return (sorted[mid - 1] + sorted[mid]) / 2
}

/** Move `amount` from loser to winner, clamped so loser never goes negative. */
export function transferWealth(winner: Agent, loser: Agent, amount: number): void {
  const transferred = Math.min(amount, Math.max(0, loser.wealth))
  loser.wealth -= transferred
  winner.wealth += transferred
}

/** Skim `amount` from each agent via `skim`, then split the pool equally. */
export function redistributeEqually(agents: Agent[], skim: (a: Agent) => number): void {
  if (agents.length === 0) return
  let pool = 0
  for (const a of agents) {
    const taken = skim(a)
    a.wealth -= taken
    pool += taken
  }
  const share = pool / agents.length
  for (const a of agents) a.wealth += share
}
