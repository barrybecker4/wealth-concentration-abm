import { throwIfAborted, yieldToUi, type RunOptions } from './async'
import { percentile } from './metrics'
import { mulberry32 } from './rng'
import { runSingleSimulation } from './run'
import type { AggregatedResult, PercentileBand, RunResult, SimParams, YearSnapshot } from './types'

function emptyBand(): PercentileBand {
  return { p10: [], p50: [], p90: [] }
}

function percentileBand(values: number[]): { p10: number; p50: number; p90: number } {
  return {
    p10: percentile(values, 10),
    p50: percentile(values, 50),
    p90: percentile(values, 90),
  }
}

function pushBand(band: PercentileBand, values: number[]): void {
  const { p10, p50, p90 } = percentileBand(values)
  band.p10.push(p10)
  band.p50.push(p50)
  band.p90.push(p90)
}

function metricAt(snap: YearSnapshot, key: 'gini' | 'top1Share' | 'top10Share' | 'effectiveHolders'): number {
  return snap[key]
}

export async function runMonteCarlo(params: SimParams, options?: RunOptions): Promise<AggregatedResult> {
  if (params.monteCarloRuns < 1) {
    return {
      years: [],
      gini: emptyBand(),
      top1: emptyBand(),
      top10: emptyBand(),
      effectiveHolders: emptyBand(),
      cohortSharesMedian: {},
      runs: [],
    }
  }

  throwIfAborted(options?.signal)

  const rand = mulberry32(params.seed)
  const runs: RunResult[] = []
  for (let r = 0; r < params.monteCarloRuns; r++) {
    throwIfAborted(options?.signal)
    runs.push(runSingleSimulation(params, rand))
    options?.onProgress?.((r + 1) / params.monteCarloRuns)
    await yieldToUi()
  }

  const years = runs[0].snapshots.map((s) => s.year)
  const gini = emptyBand()
  const top1 = emptyBand()
  const top10 = emptyBand()
  const effectiveHoldersAgg = emptyBand()
  const cohortSharesMedian: Record<number, number[]> = {}

  for (let yi = 0; yi < years.length; yi++) {
    pushBand(
      gini,
      runs.map((r) => metricAt(r.snapshots[yi], 'gini'))
    )
    pushBand(
      top1,
      runs.map((r) => metricAt(r.snapshots[yi], 'top1Share'))
    )
    pushBand(
      top10,
      runs.map((r) => metricAt(r.snapshots[yi], 'top10Share'))
    )
    pushBand(
      effectiveHoldersAgg,
      runs.map((r) => metricAt(r.snapshots[yi], 'effectiveHolders'))
    )

    const cohortsThisYear = new Set<number>()
    for (const r of runs) {
      for (const c in r.snapshots[yi].cohortShares) cohortsThisYear.add(Number(c))
    }
    for (const c of cohortsThisYear) {
      if (!cohortSharesMedian[c]) cohortSharesMedian[c] = new Array(years.length).fill(0)
      const vals = runs.map((r) => r.snapshots[yi].cohortShares[c] || 0)
      cohortSharesMedian[c][yi] = percentile(vals, 50)
    }
  }

  return { years, gini, top1, top10, effectiveHolders: effectiveHoldersAgg, cohortSharesMedian, runs }
}
