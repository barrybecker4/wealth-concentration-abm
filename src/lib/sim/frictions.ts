import type { Agent, SimParams } from './types'
import { meanWealth, medianWealth, redistributeEqually } from './wealth'

function applySpending(agents: Agent[], rate: number): void {
  if (rate <= 0) return
  redistributeEqually(agents, (a) => a.wealth * rate)
}

function applyLostKeys(agents: Agent[], prob: number, lossFraction: number, rand: () => number): void {
  for (const a of agents) {
    if (rand() < prob) {
      a.wealth *= 1 - lossFraction
    }
  }
}

function applyInheritance(agents: Agent[], rate: number, heirCount: number, rand: () => number): void {
  if (heirCount <= 1) return
  const newAgents: Agent[] = []
  for (const a of agents) {
    if (rand() < rate) {
      const share = a.wealth / heirCount
      a.wealth = share
      for (let h = 1; h < heirCount; h++) {
        newAgents.push({ wealth: share, cohort: a.cohort })
      }
    }
  }
  agents.push(...newAgents)
}

function applyRedistributionTax(agents: Agent[], taxRate: number, thresholdMult: number): void {
  if (taxRate <= 0) return
  const threshold = thresholdMult * meanWealth(agents)
  redistributeEqually(agents, (a) => (a.wealth > threshold ? (a.wealth - threshold) * taxRate : 0))
}

function applyCantillon(agents: Agent[], fiatGrowthRate: number, monetaryRegime: number): void {
  const fiatStrength = fiatGrowthRate * (1 - monetaryRegime)
  if (fiatStrength <= 0) return
  const median = medianWealth(agents)
  for (const a of agents) {
    if (a.wealth > median) a.wealth *= 1 + fiatStrength
  }
}

function applyAiInequality(agents: Agent[], rate: number): void {
  if (rate <= 0) return
  const sorted = [...agents].sort((a, b) => b.wealth - a.wealth)
  const cutoffIdx = Math.max(1, Math.round(agents.length * 0.1))
  const cutoffWealth = sorted[cutoffIdx - 1]?.wealth ?? Infinity
  for (const a of agents) {
    if (a.wealth >= cutoffWealth) a.wealth *= 1 + rate
  }
}

/** Annual frictions and policy layers applied once per simulated year. */
export function applyAnnualFrictions(agents: Agent[], params: SimParams, rand: () => number): void {
  applySpending(agents, params.spendingRate)
  applyLostKeys(agents, params.lostKeyProb, params.lostKeyLossFraction, rand)
  applyInheritance(agents, params.inheritanceRate, params.heirCount, rand)
  // Recompute thresholds after wealth-changing steps above.
  applyRedistributionTax(agents, params.redistributionTaxRate, params.redistributionThresholdMult)
  applyCantillon(agents, params.fiatMoneyGrowthRate, params.monetaryRegime)
  applyAiInequality(agents, params.aiInequalityRate)
}
