// Agent-based model of wealth concentration under blended
// yard-sale / buy-and-hold trading mechanics and blended fiat / bitcoin
// monetary regimes, with an independent AI-driven-inequality layer.
//
// This is a deliberately transparent, simplified model — every mechanism
// below is a modeling *choice*, not an empirical fact. See the in-app
// "Methodology" panel for the reasoning behind each equation.

export interface SimParams {
  numAgents: number
  years: number
  tradesPerYear: number // aggregate pairwise transaction events per year, economy-wide

  mechanismBlend: number // 0 = pure yard-sale, 1 = pure buy-and-hold
  monetaryRegime: number // 0 = pure fiat, 1 = pure bitcoin

  wagerFraction: number // yard-sale: fraction of poorer agent's wealth wagered
  richWinBias: number // yard-sale: 0 = fair coin flip, >0 = wealthier agent favored

  buyHoldUnitFraction: number // buy-and-hold: size of each acquisition, as fraction of mean wealth
  preferentialAttachment: number // buy-and-hold: exponent on wealth for buyer-selection probability

  spendingRate: number // fraction of wealth spent (redistributed to others) per year
  lostKeyProb: number // probability per agent per year of a "lost key" event
  lostKeyLossFraction: number // fraction of wealth lost in such an event (removed from supply)
  inheritanceRate: number // probability per agent per year of an inheritance-split event
  heirCount: number // number of heirs when a split occurs

  redistributionTaxRate: number // UBI-style: fraction skimmed above threshold, split equally among all
  redistributionThresholdMult: number // threshold, as a multiple of mean wealth

  fiatMoneyGrowthRate: number // annual injection rate to above-median holders (Cantillon effect), full strength at regime=0
  creditLeverage: number // fiat-side max extra multiplier on yard-sale wager size for above-median holders, full strength at regime=0
  creditLeverageFloor: number // bitcoin-side floor: lending never fully disappears, just shrinks to smaller, shorter-duration loans

  aiInequalityRate: number // annual injection rate to top decile (automation returns to capital), independent of regime

  entrantsPerYear: number // new agents added per year
  entrantCapitalMult: number // new entrant's fiat capital, as a multiple of the *initial* mean wealth
  priceAppreciationRate: number // annual growth in BTC price, which shrinks how much BTC a fixed fiat sum buys

  monteCarloRuns: number
  seed: number
}

/** Numeric SimParams keys that can be swept in sensitivity analysis. */
export type SweepableParam = {
  [K in keyof SimParams]: SimParams[K] extends number ? K : never
}[keyof SimParams]

export interface YearSnapshot {
  year: number
  gini: number
  top1Share: number
  top10Share: number
  effectiveHolders: number // 1 / HHI
  cohortShares: Record<number, number> // cohort year -> share of total wealth
}

export interface RunResult {
  snapshots: YearSnapshot[]
}

export interface PercentileBand {
  p10: number[]
  p50: number[]
  p90: number[]
}

export interface AggregatedResult {
  years: number[]
  gini: PercentileBand
  top1: PercentileBand
  top10: PercentileBand
  effectiveHolders: PercentileBand
  cohortSharesMedian: Record<number, number[]> // cohort -> per-year median share
  runs: RunResult[]
}

export interface SweepPoint {
  paramValue: number
  medianYearsToThreshold: number | null // null = threshold never reached within horizon
}

export interface Agent {
  wealth: number
  cohort: number
}
