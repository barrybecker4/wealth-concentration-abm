# Wealth Concentration ABM

An agent-based model exploring wealth concentration dynamics under a
continuous blend of two trading mechanisms (yard-sale wagering vs.
buy-and-hold preferential attachment) and a continuous blend of two
monetary regimes (fiat vs. bitcoin), with an independent AI-driven
automation-return layer.

Built to stress-test claims like Michael Green's "Bitcoin ends up like a
Monopoly game" thesis against a buy-and-hold-realistic mechanism, and to
separate monetary-regime effects from automation-driven inequality effects.

## Project structure

```
src/
  lib/
    sim.ts                 simulation engine — agents, transaction rules,
                           frictions, Monte Carlo runner, sensitivity sweep
    components/
      ChartFrame.svelte    shared chart chrome (title + panel)
      ChartLegend.svelte   series color legend
      BandChart.svelte     canvas line chart w/ percentile bands (Monte Carlo)
      SweepChart.svelte    canvas line chart for the sensitivity-sweep tab
  App.svelte               UI: sliders, tabs (Simulation / Sensitivity / Methodology)
  main.ts                  Svelte app entry point
```

All modeling logic lives in `sim.ts` and has no dependency on Svelte —
it's plain TypeScript, so it's straightforward to unit test or reuse
in a different UI.

## Live site

https://barrybecker4.github.io/wealth-concentration-abm/

## Publishing

The site is published with GitHub Pages via the **Publish the website**
workflow (manual only — Actions → "Publish the website" → Run workflow).

One-time setup: Settings → Pages → Source → **GitHub Actions**.

## Development

```bash
npm install
npm run dev      # local dev server with hot reload
npm run build    # production build -> dist/index.html (single self-contained file)
npm run check    # svelte-check for type errors
```

`vite.config.ts` uses `vite-plugin-singlefile` so `npm run build` inlines
all JS/CSS into one `dist/index.html`. The Vite `base` is set to
`/wealth-concentration-abm/` so the built site works on the GitHub Pages
project URL.

## Where to extend

- **New friction or mechanism**: add a parameter to `SimParams` in
  `sim.ts`, implement its effect inside `runSingleSimulation`, then add
  a corresponding slider in `App.svelte`. Document the assumption in the
  Methodology tab's markup at the bottom of `App.svelte`.
- **New chart / metric**: compute it in `recordSnapshot` inside
  `runSingleSimulation`, aggregate percentiles for it in `runMonteCarlo`,
  then render it with a new `<BandChart>` in `App.svelte`.
- **New sensitivity-sweep parameter**: add an entry to `sweepConfig` in
  `App.svelte` — it just needs a label and an array of values to sweep,
  `runSensitivitySweep` in `sim.ts` handles the rest generically via
  `keyof SimParams`.

## Known simplifications (see also the in-app Methodology tab)

- No labor market, wages, or goods economy — spending and AI-driven
  inequality are abstracted as direct wealth transfers.
- No leverage-driven liquidation cascades (credit leverage amplifies
  wager size but doesn't trigger forced deleveraging events).
- All rates are held constant through the simulated horizon — no regime
  change or policy response to rising inequality mid-simulation.
- Gini / top-1% / effective-holder metrics are computed over simulated
  agents only; no distinction between individuals and institutions or
  exchanges holding on behalf of many people.
