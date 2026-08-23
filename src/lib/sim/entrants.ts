import type { Agent, SimParams } from './types'

export interface EntrantState {
  price: number
}

/** Appreciate price and add stochastic new entrants for the given year. */
export function addEntrants(
  agents: Agent[],
  params: SimParams,
  year: number,
  state: EntrantState,
  rand: () => number
): void {
  const expectedEntrants = params.entrantsPerYear
  const numEntrants = Math.floor(expectedEntrants) + (rand() < expectedEntrants % 1 ? 1 : 0)
  state.price = state.price * (1 + params.priceAppreciationRate)
  for (let i = 0; i < numEntrants; i++) {
    const fiatCapital = params.entrantCapitalMult // in units of initial mean wealth (=1) of fiat
    const btcAcquired = fiatCapital / state.price
    agents.push({ wealth: btcAcquired, cohort: year })
  }
}
