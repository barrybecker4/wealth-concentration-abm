import type { Agent, SimParams } from './types'
import { medianWealth, transferWealth } from './wealth'

/** One yard-sale wager between two randomly chosen agents. Conserves total wealth. */
export function yardSaleTrade(agents: Agent[], params: SimParams, rand: () => number): void {
  const i = Math.floor(rand() * agents.length)
  let j = Math.floor(rand() * agents.length)
  while (j === i) j = Math.floor(rand() * agents.length)

  const ai = agents[i]
  const aj = agents[j]
  const poorer = Math.min(ai.wealth, aj.wealth)
  let wager = params.wagerFraction * poorer

  // Credit leverage: above-median holders can wager more. Fades toward the bitcoin end of the
  // regime slider but never hits zero — reduced but non-zero lending.
  const median = medianWealth(agents)
  const leverageStrength =
    params.creditLeverage * (1 - params.monetaryRegime) + params.creditLeverageFloor * params.monetaryRegime
  if (Math.max(ai.wealth, aj.wealth) > median && leverageStrength > 0) {
    wager *= 1 + leverageStrength
  }

  const wealthDiff = ai.wealth - aj.wealth
  const wealthSum = ai.wealth + aj.wealth || 1
  const pIWins = Math.min(0.97, Math.max(0.03, 0.5 + params.richWinBias * (wealthDiff / wealthSum)))

  if (rand() < pIWins) {
    transferWealth(ai, aj, wager)
  } else {
    transferWealth(aj, ai, wager)
  }
}
