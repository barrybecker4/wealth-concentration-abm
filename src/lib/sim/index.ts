export type {
  Agent,
  AggregatedResult,
  PercentileBand,
  RunResult,
  SimParams,
  SweepPoint,
  SweepableParam,
  YearSnapshot,
} from './types'

export type { RunOptions } from './async'
export { defaultParams } from './defaults'
export { runMonteCarlo } from './monteCarlo'
export { runSingleSimulation } from './run'
export { runSensitivitySweep, yearsToThreshold, type ThresholdMetric } from './sweep'
