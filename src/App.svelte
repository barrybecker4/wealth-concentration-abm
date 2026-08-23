<script lang="ts">
  import { defaultParams, runMonteCarlo, runSensitivitySweep, type SimParams, type AggregatedResult, type SweepPoint } from './lib/sim'
  import BandChart from './lib/components/BandChart.svelte'
  import SweepChart from './lib/components/SweepChart.svelte'

  let params: SimParams = defaultParams()
  let result: AggregatedResult | null = null
  let running = false
  let tab: 'sim' | 'sensitivity' | 'method' = 'sim'

  const cohortColors = ['#f7931a', '#4dd0e1', '#ba68c8', '#81c784', '#ffd54f', '#e57373', '#90a4ae']

  function run() {
    running = true
    setTimeout(() => {
      result = runMonteCarlo(params)
      running = false
    }, 10)
  }

  run()

  // --- sensitivity tab state ---
  let sweepParam: 'tradesPerYear' | 'numAgents' | 'wagerFraction' = 'tradesPerYear'
  let sweepMetric: 'gini' | 'top1Share' = 'gini'
  let sweepThreshold = 0.9
  let sweepRunsPerPoint = 20
  let sweepResult: SweepPoint[] | null = null
  let sweepRunning = false

  const sweepConfig = {
    tradesPerYear: { label: 'Trades / year (economy-wide)', values: [500, 1000, 2000, 4000, 8000, 16000, 32000] },
    numAgents: { label: 'Number of agents', values: [100, 250, 500, 1000, 2000, 4000] },
    wagerFraction: { label: 'Wager fraction (yard-sale)', values: [0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4] },
  }

  function runSweep() {
    sweepRunning = true
    setTimeout(() => {
      const cfg = sweepConfig[sweepParam]
      sweepResult = runSensitivitySweep(params, sweepParam, cfg.values, sweepMetric, sweepThreshold, sweepRunsPerPoint)
      sweepRunning = false
    }, 10)
  }

  $: cohortEntries = result
    ? Object.entries(result.cohortSharesMedian)
        .map(([c, vals]) => ({ cohort: Number(c), vals }))
        .sort((a, b) => a.cohort - b.cohort)
        .filter((_, i, arr) => arr.length <= 7 || i % Math.ceil(arr.length / 7) === 0)
    : []

  function mechanismLabel(v: number) {
    if (v < 0.15) return 'Mostly yard-sale'
    if (v > 0.85) return 'Mostly buy-and-hold'
    return Math.round((1 - v) * 100) + '% yard-sale / ' + Math.round(v * 100) + '% buy-hold'
  }
  function regimeLabel(v: number) {
    if (v < 0.15) return 'Mostly fiat'
    if (v > 0.85) return 'Mostly bitcoin'
    return Math.round((1 - v) * 100) + '% fiat / ' + Math.round(v * 100) + '% bitcoin'
  }
  function sweepTitle(metric: string, threshold: number) {
    return 'Median years to ' + (metric === 'gini' ? 'Gini' : 'top-1% share') + ' \u2265 ' + threshold
  }
</script>

<main>
  <header>
    <h1>Wealth Concentration ABM</h1>
    <p class="subtitle">
      Blended yard-sale &harr; buy-and-hold trading, blended fiat &harr; bitcoin monetary regime, plus an independent
      AI-driven-inequality layer.
    </p>
  </header>

  <nav class="tabs">
    <button class:active={tab === 'sim'} on:click={() => (tab = 'sim')}>Simulation</button>
    <button class:active={tab === 'sensitivity'} on:click={() => (tab = 'sensitivity')}>Sensitivity Sweep</button>
    <button class:active={tab === 'method'} on:click={() => (tab = 'method')}>Methodology</button>
  </nav>

  {#if tab === 'sim'}
    <div class="layout">
      <div class="controls">
        <section>
          <h2>Core sliders</h2>
          <label>
            Mechanism: <span class="val">{mechanismLabel(params.mechanismBlend)}</span>
            <input type="range" min="0" max="1" step="0.01" bind:value={params.mechanismBlend} on:change={run} />
            <div class="rangecaps"><span>Yard-sale</span><span>Buy-and-hold</span></div>
          </label>
          <label>
            Monetary regime: <span class="val">{regimeLabel(params.monetaryRegime)}</span>
            <input type="range" min="0" max="1" step="0.01" bind:value={params.monetaryRegime} on:change={run} />
            <div class="rangecaps"><span>Fiat only</span><span>Bitcoin only</span></div>
          </label>
          <label>
            AI-driven inequality (automation returns to top decile): <span class="val">{(params.aiInequalityRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.15" step="0.005" bind:value={params.aiInequalityRate} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Population &amp; time</h2>
          <label>
            Agents: <span class="val">{params.numAgents}</span>
            <input type="range" min="100" max="3000" step="100" bind:value={params.numAgents} on:change={run} />
          </label>
          <label>
            Years simulated: <span class="val">{params.years}</span>
            <input type="range" min="5" max="30" step="1" bind:value={params.years} on:change={run} />
          </label>
          <label>
            Trades / year (economy-wide): <span class="val">{params.tradesPerYear}</span>
            <input type="range" min="200" max="32000" step="200" bind:value={params.tradesPerYear} on:change={run} />
          </label>
          <label>
            Monte Carlo runs: <span class="val">{params.monteCarloRuns}</span>
            <input type="range" min="5" max="200" step="5" bind:value={params.monteCarloRuns} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Yard-sale mechanics</h2>
          <label>
            Wager fraction: <span class="val">{params.wagerFraction.toFixed(2)}</span>
            <input type="range" min="0.01" max="0.5" step="0.01" bind:value={params.wagerFraction} on:change={run} />
          </label>
          <label>
            Rich-win bias: <span class="val">{params.richWinBias.toFixed(2)}</span>
            <input type="range" min="0" max="0.3" step="0.01" bind:value={params.richWinBias} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Buy-and-hold mechanics</h2>
          <label>
            Acquisition size (&times; mean wealth): <span class="val">{params.buyHoldUnitFraction.toFixed(3)}</span>
            <input type="range" min="0.001" max="0.05" step="0.001" bind:value={params.buyHoldUnitFraction} on:change={run} />
          </label>
          <label>
            Preferential attachment exponent: <span class="val">{params.preferentialAttachment.toFixed(2)}</span>
            <input type="range" min="0" max="3" step="0.1" bind:value={params.preferentialAttachment} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Frictions</h2>
          <label>
            Spending rate (redistributed): <span class="val">{(params.spendingRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.2" step="0.005" bind:value={params.spendingRate} on:change={run} />
          </label>
          <label>
            Lost-key probability: <span class="val">{(params.lostKeyProb * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.05" step="0.001" bind:value={params.lostKeyProb} on:change={run} />
          </label>
          <label>
            Inheritance-split probability: <span class="val">{(params.inheritanceRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.08" step="0.001" bind:value={params.inheritanceRate} on:change={run} />
          </label>
          <label>
            Heirs per split: <span class="val">{params.heirCount}</span>
            <input type="range" min="1" max="5" step="1" bind:value={params.heirCount} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Redistribution (UBI-style, independent of BTC)</h2>
          <label>
            Redistribution tax rate: <span class="val">{(params.redistributionTaxRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.15" step="0.005" bind:value={params.redistributionTaxRate} on:change={run} />
          </label>
          <label>
            Tax threshold (&times; mean wealth): <span class="val">{params.redistributionThresholdMult.toFixed(1)}&times;</span>
            <input type="range" min="1" max="10" step="0.5" bind:value={params.redistributionThresholdMult} on:change={run} />
          </label>
        </section>

        <section>
          <h2>Money &amp; credit (fiat-side strength)</h2>
          <label>
            Fiat money growth (Cantillon effect): <span class="val">{(params.fiatMoneyGrowthRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.1" step="0.002" bind:value={params.fiatMoneyGrowthRate} on:change={run} />
          </label>
          <label>
            Credit leverage — fiat-side max: <span class="val">{params.creditLeverage.toFixed(2)}&times;</span>
            <input type="range" min="0" max="2" step="0.05" bind:value={params.creditLeverage} on:change={run} />
          </label>
          <label>
            Credit leverage — bitcoin-side floor: <span class="val">{params.creditLeverageFloor.toFixed(2)}&times;</span>
            <input type="range" min="0" max="1" step="0.02" bind:value={params.creditLeverageFloor} on:change={run} />
          </label>
          <p class="hint">
            Lending doesn't disappear on a bitcoin standard, it shrinks — smaller amounts, shorter durations. The
            floor sets how much leverage remains available even at monetary regime = 1.
          </p>
        </section>

        <section>
          <h2>New entrants</h2>
          <label>
            New entrants / year: <span class="val">{params.entrantsPerYear}</span>
            <input type="range" min="0" max="100" step="1" bind:value={params.entrantsPerYear} on:change={run} />
          </label>
          <label>
            Entrant capital (&times; initial mean wealth): <span class="val">{params.entrantCapitalMult.toFixed(1)}&times;</span>
            <input type="range" min="0.1" max="5" step="0.1" bind:value={params.entrantCapitalMult} on:change={run} />
          </label>
          <label>
            Price appreciation: <span class="val">{(params.priceAppreciationRate * 100).toFixed(1)}%/yr</span>
            <input type="range" min="0" max="0.3" step="0.01" bind:value={params.priceAppreciationRate} on:change={run} />
          </label>
        </section>

        <button class="run-btn" on:click={run} disabled={running}>{running ? 'Running…' : 'Re-run Monte Carlo'}</button>
      </div>

      <div class="charts">
        {#if result}
          <BandChart
            title="Gini coefficient over time (median + 10–90th pct band)"
            years={result.years}
            p10={result.gini.p10}
            p50={result.gini.p50}
            p90={result.gini.p90}
            yMax={1}
            yFormat={(v) => v.toFixed(2)}
          />
          <BandChart
            title="Top 1% share of total wealth"
            years={result.years}
            p10={result.top1.p10}
            p50={result.top1.p50}
            p90={result.top1.p90}
            yMax={1}
            yFormat={(v) => (v * 100).toFixed(0) + '%'}
            color="#e57373"
          />
          <BandChart
            title="Effective number of holders (1 / HHI)"
            years={result.years}
            p10={result.effectiveHolders.p10}
            p50={result.effectiveHolders.p50}
            p90={result.effectiveHolders.p90}
            yFormat={(v) => v.toFixed(0)}
            color="#4dd0e1"
          />
          <BandChart
            title="Cohort share of total wealth over time (dashed, by entry year)"
            years={result.years}
            p10={result.top10.p10}
            p50={result.top10.p50}
            p90={result.top10.p90}
            yMax={1}
            yFormat={(v) => (v * 100).toFixed(0) + '%'}
            color="rgba(0,0,0,0)"
            extraSeries={cohortEntries.map((c, i) => ({
              label: c.cohort === 0 ? 'Founding cohort (yr 0)' : 'Entrants yr ' + c.cohort,
              values: c.vals,
              color: cohortColors[i % cohortColors.length],
            }))}
          />
        {/if}
      </div>
    </div>
  {:else if tab === 'sensitivity'}
    <div class="layout">
      <div class="controls">
        <section>
          <h2>Sweep setup</h2>
          <label>
            Parameter to sweep
            <select bind:value={sweepParam}>
              <option value="tradesPerYear">Trades / year</option>
              <option value="numAgents">Number of agents</option>
              <option value="wagerFraction">Wager fraction (yard-sale)</option>
            </select>
          </label>
          <label>
            Threshold metric
            <select bind:value={sweepMetric}>
              <option value="gini">Gini coefficient</option>
              <option value="top1Share">Top 1% share</option>
            </select>
          </label>
          <label>
            Threshold value: <span class="val">{sweepThreshold.toFixed(2)}</span>
            <input type="range" min="0.3" max="0.99" step="0.01" bind:value={sweepThreshold} />
          </label>
          <label>
            Runs per point: <span class="val">{sweepRunsPerPoint}</span>
            <input type="range" min="5" max="50" step="5" bind:value={sweepRunsPerPoint} />
          </label>
          <p class="hint">
            Sweeps hold all other sliders (from the Simulation tab) fixed at their current values, and report the
            median simulated year at which the chosen metric first crosses your threshold.
          </p>
          <button class="run-btn" on:click={runSweep} disabled={sweepRunning}>
            {sweepRunning ? 'Running…' : 'Run sensitivity sweep'}
          </button>
        </section>
      </div>
      <div class="charts">
        {#if sweepResult}
          <SweepChart
            title={sweepTitle(sweepMetric, sweepThreshold)}
            points={sweepResult}
            xLabel={sweepConfig[sweepParam].label}
            horizon={params.years}
          />
        {:else}
          <p class="hint">Click "Run sensitivity sweep" to generate the chart.</p>
        {/if}
      </div>
    </div>
  {:else}
    <div class="method">
      <h2>What this model does and doesn't claim</h2>
      <p>
        This is a transparent toy model, not a validated economic forecast. Every mechanism below is a modeling
        choice — you can and should disagree with any of them by moving the sliders.
      </p>
      <h3>Mechanism blend</h3>
      <p>
        <strong>Yard-sale (mechanism = 0):</strong> two random agents wager a fraction of the poorer agent's wealth
        on a biased coin flip. This is the classic non-ergodic kinetic-exchange process behind claims that repeated
        wealth-proportional trading mathematically converges to monopoly, regardless of the asset involved.
      </p>
      <p>
        <strong>Buy-and-hold (mechanism = 1):</strong> a buyer is selected with probability proportional to
        wealth<sup>exponent</sup> (preferential attachment — the rich can deploy more capital), and acquires a small
        unit sourced diffusely from the rest of the market. There is no symmetric downside risk here — it's a
        one-directional accumulation process, not a wager.
      </p>
      <h3>Monetary regime blend</h3>
      <p>
        <strong>Fiat (regime = 0):</strong> two effects scale to full strength — a Cantillon-style annual injection to
        above-median holders (representing newly created money reaching asset owners first), and credit leverage at
        its fiat-side maximum, letting above-median holders wager more than their raw wealth in yard-sale trades.
      </p>
      <p>
        <strong>Bitcoin (regime = 1):</strong> the Cantillon injection fades fully to zero (no discretionary
        issuance). Credit leverage fades toward its <em>floor</em>, not to zero — reduced but non-zero lending,
        modeled as a lower ceiling on the amplification itself rather than cutting anyone off. This is a deliberate
        choice: real economies under a bitcoin standard would likely still see collateralized lending, just smaller
        and shorter-duration than fiat-era leverage.
      </p>
      <p>
        <strong>On scope:</strong> this model treats the wider economy (wages, venture financing, goods and
        services) as out of scope by design — only BTC-denominated wealth dynamics are simulated. That also means it
        doesn't distinguish debt-financed ventures from equity/profit-share-financed ones; if you believe ventures
        shift toward equity financing under hard money, that shows up here only indirectly, as reduced overall credit
        leverage rather than as a separate financing-structure mechanic.
      </p>
      <p>
        <strong>On spending:</strong> the spending-rate friction is a flat annual rate, deliberately not a function of
        price appreciation — reflecting the assumption that non-monetary utility (needing to live) keeps spending
        roughly stable regardless of how much the asset has appreciated.
      </p>
      <p>
        <strong>Realistic regime setting:</strong> a pure 0 or pure 1 regime is a stress-test extreme. A more
        realistic near/medium-term expectation is a hybrid fiat/bitcoin economy — try the regime slider around
        0.3–0.6 rather than either endpoint.
      </p>
      <h3>AI-driven inequality</h3>
      <p>
        An independent annual return injected to the top decile, representing automation capital returns accruing to
        owners rather than labor. This is deliberately orthogonal to the monetary regime slider, so you can test your
        opening claim: inequality driven by automation trends independently of whether the underlying money is fiat
        or bitcoin.
      </p>
      <h3>Frictions</h3>
      <ul>
        <li><strong>Spending</strong> is redistributed equally to all other agents (money re-entering the economy) — a mild equalizing force.</li>
        <li><strong>Lost keys</strong> are stochastic and permanently removed from the system — deflationary, not redistributive.</li>
        <li><strong>Inheritance</strong> splits an agent's wealth across N new heir-agents — a strong equalizing force at realistic rates.</li>
        <li><strong>Redistribution tax</strong> is your explicit UBI lever — skims wealth above a threshold and splits it equally among everyone, independent of the monetary regime slider, so you can test UBI's effect with or without bitcoin.</li>
      </ul>
      <h3>New entrants &amp; price</h3>
      <p>
        Entrants arrive with fixed fiat capital but convert it to the asset at a price that appreciates over time, so
        later entrants receive fewer units per dollar. The "cohort share" chart on the Simulation tab lets you see
        directly whether later cohorts are being diluted into irrelevance or are still capturing a meaningful,
        growing share.
      </p>
      <h3>Known limitations</h3>
      <ul>
        <li>No behavioral response to price (no panic selling, no leverage-driven liquidation cascades).</li>
        <li>No labor market, wages, or goods economy — "spending" and "AI inequality" are abstracted as wealth transfers, not modeled production.</li>
        <li>Gini/top-1%/effective-holders are computed over living agents only; the model doesn't distinguish individuals from institutions or exchanges holding on behalf of many people.</li>
        <li>All rates are constant through the simulated horizon — no regime change, no policy response to rising inequality.</li>
      </ul>
    </div>
  {/if}
</main>

<style>
  :global(body) {
    margin: 0;
    background: #0e0e11;
    color: #e8e8ec;
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px 16px 60px;
  }
  header h1 {
    font-size: 22px;
    margin: 0 0 4px;
  }
  .subtitle {
    color: #9a9aa4;
    font-size: 13px;
    margin: 0 0 16px;
    max-width: 700px;
  }
  .tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 16px;
    border-bottom: 1px solid #2a2a30;
  }
  .tabs button {
    background: none;
    border: none;
    color: #9a9aa4;
    padding: 8px 14px;
    font-size: 13px;
    cursor: pointer;
    border-bottom: 2px solid transparent;
  }
  .tabs button.active {
    color: #f7931a;
    border-bottom-color: #f7931a;
  }
  .layout {
    display: grid;
    grid-template-columns: 300px 1fr;
    gap: 20px;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: 1fr;
    }
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .controls section {
    background: #17171c;
    border-radius: 10px;
    padding: 12px 14px;
  }
  .controls h2 {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #7a7a84;
    margin: 0 0 10px;
  }
  label {
    display: block;
    font-size: 12px;
    color: #cfcfd6;
    margin-bottom: 10px;
  }
  .val {
    color: #f7931a;
    font-weight: 600;
  }
  input[type='range'] {
    width: 100%;
    margin-top: 4px;
    accent-color: #f7931a;
  }
  select {
    width: 100%;
    margin-top: 4px;
    background: #0e0e11;
    color: #e8e8ec;
    border: 1px solid #2a2a30;
    border-radius: 6px;
    padding: 5px;
  }
  .rangecaps {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: #6a6a74;
  }
  .run-btn {
    background: #f7931a;
    color: #0e0e11;
    border: none;
    border-radius: 8px;
    padding: 10px;
    font-weight: 700;
    font-size: 13px;
    cursor: pointer;
    width: 100%;
  }
  .run-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .charts {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .hint {
    font-size: 11px;
    color: #7a7a84;
    line-height: 1.5;
  }
  .method {
    max-width: 760px;
    line-height: 1.6;
    font-size: 13px;
    color: #cfcfd6;
    text-align: left;
  }
  .method h2 {
    font-size: 16px;
    color: #f0f0f4;
  }
  .method h3 {
    font-size: 13px;
    color: #f7931a;
    margin-top: 20px;
    margin-bottom: 4px;
  }
</style>
