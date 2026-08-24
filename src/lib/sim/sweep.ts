import { throwIfAborted, yieldToUi, type RunOptions } from './async'
import { percentile } from './metrics'
import { mulberry32 } from './rng'
import { runSingleSimulation } from './run'
import type { RunResult, SimParams, SweepPoint, SweepableParam, YearSnapshot } from './types'

export type ThresholdMetric = 'gini' | 'top1Share' | 'top10Share'

export function yearsToThreshold(
  result: RunResult,
  metric: ThresholdMetric,
  thresholdValue: number
): number | null {
  for (const snap of result.snapshots) {
    const metricVal = metricValue(snap, metric)
    if (metricVal >= thresholdValue) return snap.year
  }
  return null
}

function metricValue(snap: YearSnapshot, metric: ThresholdMetric): number {
  if (metric === 'gini') return snap.gini
  if (metric === 'top1Share') return snap.top1Share
  return snap.top10Share
}

export async function runSensitivitySweep(
  baseParams: SimParams,
  paramKey: SweepableParam,
  values: number[],
  thresholdMetric: ThresholdMetric,
  thresholdValue: number,
  runsPerPoint: number,
  options?: RunOptions
): Promise<SweepPoint[]> {
  const rand = mulberry32(baseParams.seed + 12345)
  const results: SweepPoint[] = []
  const total = Math.max(1, values.length * runsPerPoint)
  let completed = 0

  throwIfAborted(options?.signal)

  for (const v of values) {
    const p: SimParams = { ...baseParams, [paramKey]: v, monteCarloRuns: runsPerPoint }
    const yearsHits: number[] = []
    for (let r = 0; r < runsPerPoint; r++) {
      throwIfAborted(options?.signal)
      const hit = yearsToThreshold(runSingleSimulation(p, rand), thresholdMetric, thresholdValue)
      if (hit !== null) yearsHits.push(hit)
      completed++
      options?.onProgress?.(completed / total)
      await yieldToUi()
    }
    results.push({
      paramValue: v,
      medianYearsToThreshold: yearsHits.length > 0 ? percentile(yearsHits, 50) : null,
    })
  }
  return results
}
