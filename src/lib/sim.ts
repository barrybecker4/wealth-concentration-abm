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

export interface AggregatedResult {
  years: number[]
  gini: { p10: number[]; p50: number[]; p90: number[] }
  top1: { p10: number[]; p50: number[]; p90: number[] }
  top10: { p10: number[]; p50: number[]; p90: number[] }
  effectiveHolders: { p10: number[]; p50: number[]; p90: number[] }
  cohortSharesMedian: Record<number, number[]> // cohort -> per-year median share
  runs: RunResult[]
}

// --- deterministic PRNG (mulberry32) so results are reproducible per seed ---
function mulberry32(seed: number) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Agent {
  wealth: number
  cohort: number
}

function gini(wealths: number[]): number {
  const n = wealths.length
  const sorted = [...wealths].sort((a, b) => a - b)
  let cumulative = 0
  let numerator = 0
  const total = sorted.reduce((a, b) => a + b, 0)
  if (total <= 0) return 0
  for (let i = 0; i < n; i++) {
    cumulative += sorted[i]
    numerator += cumulative
  }
  // standard Gini from sorted cumulative sums
  return (n + 1 - (2 * numerator) / total) / n
}

function topShare(wealths: number[], fraction: number): number {
  const n = wealths.length
  const k = Math.max(1, Math.round(n * fraction))
  const sorted = [...wealths].sort((a, b) => b - a)
  const top = sorted.slice(0, k).reduce((a, b) => a + b, 0)
  const total = sorted.reduce((a, b) => a + b, 0)
  return total > 0 ? top / total : 0
}

function effectiveHolders(wealths: number[]): number {
  const total = wealths.reduce((a, b) => a + b, 0)
  if (total <= 0) return 0
  const hhi = wealths.reduce((acc, w) => acc + Math.pow(w / total, 2), 0)
  return hhi > 0 ? 1 / hhi : 0
}

export function runSingleSimulation(params: SimParams, rand: () => number): RunResult {
  const agents: Agent[] = []
  for (let i = 0; i < params.numAgents; i++) {
    agents.push({ wealth: 1, cohort: 0 })
  }

  const snapshots: YearSnapshot[] = []
  let price = 1

  const recordSnapshot = (year: number) => {
    const wealths = agents.map((a) => a.wealth)
    const cohortTotals: Record<number, number> = {}
    const total = wealths.reduce((a, b) => a + b, 0)
    for (const a of agents) {
      cohortTotals[a.cohort] = (cohortTotals[a.cohort] || 0) + a.wealth
    }
    const cohortShares: Record<number, number> = {}
    for (const c in cohortTotals) {
      cohortShares[c] = total > 0 ? cohortTotals[c] / total : 0
    }
    snapshots.push({
      year,
      gini: gini(wealths),
      top1Share: topShare(wealths, 0.01),
      top10Share: topShare(wealths, 0.1),
      effectiveHolders: effectiveHolders(wealths),
      cohortShares,
    })
  }

  recordSnapshot(0)

  for (let year = 1; year <= params.years; year++) {
    // --- new entrants ---
    const expectedEntrants = params.entrantsPerYear
    const numEntrants = Math.floor(expectedEntrants) + (rand() < expectedEntrants % 1 ? 1 : 0)
    price = price * (1 + params.priceAppreciationRate)
    for (let i = 0; i < numEntrants; i++) {
      const fiatCapital = params.entrantCapitalMult // in units of initial mean wealth (=1) of fiat
      const btcAcquired = fiatCapital / price
      agents.push({ wealth: btcAcquired, cohort: year })
    }

    // --- intra-year transactions ---
    const numTransactions = Math.round(params.tradesPerYear)
    for (let t = 0; t < numTransactions; t++) {
      if (agents.length < 2) break
      const isBuyHold = rand() < params.mechanismBlend
      if (!isBuyHold) {
        // yard-sale wager
        const i = Math.floor(rand() * agents.length)
        let j = Math.floor(rand() * agents.length)
        while (j === i) j = Math.floor(rand() * agents.length)
        const ai = agents[i]
        const aj = agents[j]
        const poorer = Math.min(ai.wealth, aj.wealth)
        let wager = params.wagerFraction * poorer

        // credit leverage: above-median holders can wager more. Fades toward the bitcoin end of the
        // regime slider but never hits zero — reduced but non-zero lending, smaller/shorter-duration
        // loans (modeled as a lower ceiling on the amplification itself, not a harder eligibility cutoff).
        const meanWealth = agents.reduce((a, b) => a + b.wealth, 0) / agents.length
        const leverageStrength =
          params.creditLeverage * (1 - params.monetaryRegime) + params.creditLeverageFloor * params.monetaryRegime
        if (Math.max(ai.wealth, aj.wealth) > meanWealth && leverageStrength > 0) {
          wager *= 1 + leverageStrength
        }

        const wealthDiff = ai.wealth - aj.wealth
        const wealthSum = ai.wealth + aj.wealth || 1
        const pIWins = Math.min(0.97, Math.max(0.03, 0.5 + params.richWinBias * (wealthDiff / wealthSum)))
        if (rand() < pIWins) {
          aj.wealth = Math.max(0, aj.wealth - wager)
          ai.wealth += wager
        } else {
          ai.wealth = Math.max(0, ai.wealth - wager)
          aj.wealth += wager
        }
      } else {
        // buy-and-hold: buyer chosen with probability proportional to wealth^exponent,
        // acquires a small unit diffusely sourced from the rest of the market.
        const weights = agents.map((a) => Math.pow(Math.max(a.wealth, 1e-9), params.preferentialAttachment))
        const wSum = weights.reduce((a, b) => a + b, 0)
        let r = rand() * wSum
        let buyerIdx = 0
        for (let k = 0; k < weights.length; k++) {
          r -= weights[k]
          if (r <= 0) {
            buyerIdx = k
            break
          }
        }
        const meanWealth = agents.reduce((a, b) => a + b.wealth, 0) / agents.length
        const unit = params.buyHoldUnitFraction * meanWealth
        const totalOther = agents.reduce((a, b, idx) => (idx === buyerIdx ? a : a + b.wealth), 0)
        if (totalOther > 0) {
          for (let k = 0; k < agents.length; k++) {
            if (k === buyerIdx) continue
            const share = agents[k].wealth / totalOther
            const taken = unit * share
            agents[k].wealth = Math.max(0, agents[k].wealth - taken)
          }
          agents[buyerIdx].wealth += unit
        }
      }
    }

    // --- annual frictions ---
    const meanWealth = agents.reduce((a, b) => a + b.wealth, 0) / agents.length

    // spending: redistributed to other agents equally (money re-enters the economy)
    if (params.spendingRate > 0) {
      let pool = 0
      for (const a of agents) {
        const spent = a.wealth * params.spendingRate
        a.wealth -= spent
        pool += spent
      }
      const share = pool / agents.length
      for (const a of agents) a.wealth += share
    }

    // lost keys: stochastic, permanent removal from supply
    for (const a of agents) {
      if (rand() < params.lostKeyProb) {
        a.wealth *= 1 - params.lostKeyLossFraction
      }
    }

    // inheritance: split among heirs (equalizing)
    const newAgents: Agent[] = []
    for (const a of agents) {
      if (rand() < params.inheritanceRate && params.heirCount > 1) {
        const share = a.wealth / params.heirCount
        a.wealth = share
        for (let h = 1; h < params.heirCount; h++) {
          newAgents.push({ wealth: share, cohort: a.cohort })
        }
      }
    }
    agents.push(...newAgents)

    // redistribution / UBI tax
    if (params.redistributionTaxRate > 0) {
      const threshold = params.redistributionThresholdMult * meanWealth
      let pool = 0
      for (const a of agents) {
        if (a.wealth > threshold) {
          const taxed = (a.wealth - threshold) * params.redistributionTaxRate
          a.wealth -= taxed
          pool += taxed
        }
      }
      const share = pool / agents.length
      for (const a of agents) a.wealth += share
    }

    // fiat money growth / Cantillon effect: injected to above-median holders, fades toward bitcoin regime
    const fiatStrength = params.fiatMoneyGrowthRate * (1 - params.monetaryRegime)
    if (fiatStrength > 0) {
      for (const a of agents) {
        if (a.wealth > meanWealth) a.wealth *= 1 + fiatStrength
      }
    }

    // AI-driven inequality: automation returns to top decile, independent of monetary regime
    if (params.aiInequalityRate > 0) {
      const sorted = [...agents].sort((a, b) => b.wealth - a.wealth)
      const cutoffIdx = Math.max(1, Math.round(agents.length * 0.1))
      const cutoffWealth = sorted[cutoffIdx - 1]?.wealth ?? Infinity
      for (const a of agents) {
        if (a.wealth >= cutoffWealth) a.wealth *= 1 + params.aiInequalityRate
      }
    }

    recordSnapshot(year)
  }

  return { snapshots }
}

function percentile(arr: number[], p: number): number {
  const sorted = [...arr].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))))
  return sorted[idx]
}

export function runMonteCarlo(params: SimParams, onProgress?: (frac: number) => void): AggregatedResult {
  const rand = mulberry32(params.seed)
  const runs: RunResult[] = []
  for (let r = 0; r < params.monteCarloRuns; r++) {
    runs.push(runSingleSimulation(params, rand))
    if (onProgress) onProgress((r + 1) / params.monteCarloRuns)
  }

  const years = runs[0].snapshots.map((s) => s.year)
  const gini = { p10: [] as number[], p50: [] as number[], p90: [] as number[] }
  const top1 = { p10: [] as number[], p50: [] as number[], p90: [] as number[] }
  const top10 = { p10: [] as number[], p50: [] as number[], p90: [] as number[] }
  const effectiveHoldersAgg = { p10: [] as number[], p50: [] as number[], p90: [] as number[] }
  const cohortSharesMedian: Record<number, number[]> = {}

  for (let yi = 0; yi < years.length; yi++) {
    const giniVals = runs.map((r) => r.snapshots[yi].gini)
    const top1Vals = runs.map((r) => r.snapshots[yi].top1Share)
    const top10Vals = runs.map((r) => r.snapshots[yi].top10Share)
    const ehVals = runs.map((r) => r.snapshots[yi].effectiveHolders)
    gini.p10.push(percentile(giniVals, 10))
    gini.p50.push(percentile(giniVals, 50))
    gini.p90.push(percentile(giniVals, 90))
    top1.p10.push(percentile(top1Vals, 10))
    top1.p50.push(percentile(top1Vals, 50))
    top1.p90.push(percentile(top1Vals, 90))
    top10.p10.push(percentile(top10Vals, 10))
    top10.p50.push(percentile(top10Vals, 50))
    top10.p90.push(percentile(top10Vals, 90))
    effectiveHoldersAgg.p10.push(percentile(ehVals, 10))
    effectiveHoldersAgg.p50.push(percentile(ehVals, 50))
    effectiveHoldersAgg.p90.push(percentile(ehVals, 90))

    const cohortsThisYear = new Set<number>()
    for (const r of runs) for (const c in r.snapshots[yi].cohortShares) cohortsThisYear.add(Number(c))
    for (const c of cohortsThisYear) {
      if (!cohortSharesMedian[c]) cohortSharesMedian[c] = new Array(years.length).fill(0)
      const vals = runs.map((r) => r.snapshots[yi].cohortShares[c] || 0)
      cohortSharesMedian[c][yi] = percentile(vals, 50)
    }
  }

  return { years, gini, top1, top10, effectiveHolders: effectiveHoldersAgg, cohortSharesMedian, runs }
}

// --- sensitivity sweep ---
export interface SweepPoint {
  paramValue: number
  medianYearsToThreshold: number | null // null = threshold never reached within horizon
}

export function runSensitivitySweep(
  baseParams: SimParams,
  paramKey: keyof SimParams,
  values: number[],
  thresholdMetric: 'gini' | 'top1Share',
  thresholdValue: number,
  runsPerPoint: number
): SweepPoint[] {
  const rand = mulberry32(baseParams.seed + 12345)
  const results: SweepPoint[] = []
  for (const v of values) {
    const p: SimParams = { ...baseParams, [paramKey]: v, monteCarloRuns: runsPerPoint }
    const yearsToThreshold: number[] = []
    for (let r = 0; r < runsPerPoint; r++) {
      const result = runSingleSimulation(p, rand)
      let hit: number | null = null
      for (const snap of result.snapshots) {
        const metricVal = thresholdMetric === 'gini' ? snap.gini : snap.top1Share
        if (metricVal >= thresholdValue) {
          hit = snap.year
          break
        }
      }
      if (hit !== null) yearsToThreshold.push(hit)
    }
    const median =
      yearsToThreshold.length > 0
        ? yearsToThreshold.sort((a, b) => a - b)[Math.floor(yearsToThreshold.length / 2)]
        : null
    results.push({ paramValue: v, medianYearsToThreshold: median })
  }
  return results
}

export function defaultParams(): SimParams {
  return {
    numAgents: 100,
    years: 10,
    tradesPerYear: 1000,

    mechanismBlend: 0.5,
    monetaryRegime: 0.5,

    wagerFraction: 0.1,
    richWinBias: 0.05,

    buyHoldUnitFraction: 0.01,
    preferentialAttachment: 1.0,

    spendingRate: 0.03,
    lostKeyProb: 0.01,
    lostKeyLossFraction: 0.5,
    inheritanceRate: 0.02,
    heirCount: 2,

    redistributionTaxRate: 0,
    redistributionThresholdMult: 3,

    fiatMoneyGrowthRate: 0.03,
    creditLeverage: 0.5,
    creditLeverageFloor: 0.08,

    aiInequalityRate: 0,

    entrantsPerYear: 20,
    entrantCapitalMult: 1,
    priceAppreciationRate: 0.08,

    monteCarloRuns: 10,
    seed: 42,
  }
}
