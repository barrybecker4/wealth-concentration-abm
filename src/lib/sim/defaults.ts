import type { SimParams } from './types'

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
