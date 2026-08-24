<script lang="ts">
  import { defaultParams, runMonteCarlo, runSensitivitySweep, type SimParams, type AggregatedResult, type SweepPoint } from './lib/sim'
  import BandChart from './lib/components/BandChart.svelte'
  import SweepChart from './lib/components/SweepChart.svelte'
  import Tip from './lib/components/Tip.svelte'

  let params: SimParams = defaultParams()
  let result: AggregatedResult | null = null
  let running = false
  let progress = 0
  let mcAbort: AbortController | null = null
  let tab: 'sim' | 'sensitivity' | 'method' = 'sim'

  const cohortColors = ['#f7931a', '#4dd0e1', '#ba68c8', '#81c784', '#ffd54f', '#e57373', '#90a4ae']

  function isAbortError(err: unknown): boolean {
    return err instanceof DOMException && err.name === 'AbortError'
  }

  async function run() {
    mcAbort?.abort()
    const ac = new AbortController()
    mcAbort = ac
    running = true
    progress = 0
    try {
      result = await runMonteCarlo(params, {
        signal: ac.signal,
        onProgress: (frac) => {
          progress = frac
        },
      })
    } catch (err) {
      if (!isAbortError(err)) throw err
    } finally {
      if (mcAbort === ac) {
        running = false
        mcAbort = null
      }
    }
  }

  function cancelRun() {
    mcAbort?.abort()
  }

  run()

  // --- sensitivity tab state ---
  let sweepParam: 'tradesPerYear' | 'numAgents' | 'wagerFraction' = 'tradesPerYear'
  let sweepMetric: 'gini' | 'top1Share' | 'top10Share' = 'gini'
  let sweepThreshold = 0.5
  let sweepRunsPerPoint = 20
  let sweepResult: SweepPoint[] | null = null
  let sweepRunning = false
  let sweepProgress = 0
  let sweepAbort: AbortController | null = null

  const sweepConfig = {
    tradesPerYear: { label: 'Trades / year (economy-wide)', values: [500, 1000, 2000, 4000, 8000, 16000, 32000] },
    numAgents: { label: 'Number of agents', values: [100, 250, 500, 1000, 2000, 4000] },
    wagerFraction: { label: 'Wager fraction (yard-sale)', values: [0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4] },
  }

  async function runSweep() {
    sweepAbort?.abort()
    const ac = new AbortController()
    sweepAbort = ac
    sweepRunning = true
    sweepProgress = 0
    try {
      const cfg = sweepConfig[sweepParam]
      sweepResult = await runSensitivitySweep(
        params,
        sweepParam,
        cfg.values,
        sweepMetric,
        sweepThreshold,
        sweepRunsPerPoint,
        {
          signal: ac.signal,
          onProgress: (frac) => {
            sweepProgress = frac
          },
        }
      )
    } catch (err) {
      if (!isAbortError(err)) throw err
    } finally {
      if (sweepAbort === ac) {
        sweepRunning = false
        sweepAbort = null
      }
    }
  }

  function cancelSweep() {
    sweepAbort?.abort()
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
    const labels: Record<string, string> = {
      gini: 'Gini',
      top1Share: 'top-1% share',
      top10Share: 'top-10% share',
    }
    return 'Median years to ' + (labels[metric] ?? metric) + ' \u2265 ' + threshold
  }
</script>

<main>
  <header>
    <h1>
      Bitcoin Wealth Concentration Model
      <Tip
        text="Blended yard-sale ↔ buy-and-hold trading, blended fiat ↔ bitcoin monetary regime, plus an independent AI-driven-inequality layer."
        placement="bottom"
      />
    </h1>
  </header>

  <nav class="tabs">
    <button class:active={tab === 'sim'} on:click={() => (tab = 'sim')}>Simulation</button>
    <button class:active={tab === 'sensitivity'} on:click={() => (tab = 'sensitivity')}>Sensitivity Sweep</button>
    <button class:active={tab === 'method'} on:click={() => (tab = 'method')}>Methodology</button>
  </nav>

  {#if tab === 'sim'}
    <div class="layout">
      <div class="controls">
        <div class="controls-scroll">
        <details class="panel" open>
          <summary>Core sliders</summary>
          <label>
            Mechanism: <span class="val">{mechanismLabel(params.mechanismBlend)}</span>
            <Tip text="Blend between trading mechanisms. Yard-sale: pairwise wagers that tend toward monopoly even with fair odds. Buy-and-hold: one-way accumulation via preferential attachment. Higher values concentrate wealth through rich buyers acquiring more often." />
            <input type="range" min="0" max="1" step="0.01" bind:value={params.mechanismBlend} on:change={run} />
            <div class="rangecaps"><span>Yard-sale</span><span>Buy-and-hold</span></div>
          </label>
          <label>
            Monetary regime: <span class="val">{regimeLabel(params.monetaryRegime)}</span>
            <Tip text="Blend between monetary regimes. Fiat strengthens Cantillon money injection and credit leverage (both raise inequality). Bitcoin fades issuance to zero and shrinks leverage toward its floor. Try ~0.3–0.6 for a hybrid economy rather than either extreme." />
            <input type="range" min="0" max="1" step="0.01" bind:value={params.monetaryRegime} on:change={run} />
            <div class="rangecaps"><span>Fiat only</span><span>Bitcoin only</span></div>
          </label>
          <label>
            AI-driven inequality (automation returns to top decile): <span class="val">{(params.aiInequalityRate * 100).toFixed(1)}%/yr</span>
            <Tip text="Annual return injected only to the top wealth decile (automation/capital returns). Orthogonal to the monetary regime — raises Gini and top-1% share regardless of fiat vs bitcoin." />
            <input type="range" min="0" max="0.15" step="0.005" bind:value={params.aiInequalityRate} on:change={run} />
          </label>
        </details>

        <details class="panel">
          <summary>Population &amp; time</summary>
          <label>
            Agents: <span class="val">{params.numAgents}</span>
            <Tip text="Starting population size. More agents smooths noise and slows monopoly in absolute counts, but concentration metrics (Gini, top-1%) can still rise; also increases runtime." />
            <input type="range" min="100" max="3000" step="100" bind:value={params.numAgents} on:change={run} />
          </label>
          <label>
            Years simulated: <span class="val">{params.years}</span>
            <Tip text="Simulation horizon in years. Longer runs give concentration more time to compound — expect Gini and top-1% share to climb further before frictions can offset them." />
            <input type="range" min="5" max="30" step="1" bind:value={params.years} on:change={run} />
          </label>
          <label>
            Trades / year (economy-wide): <span class="val">{params.tradesPerYear}</span>
            <Tip text="Aggregate pairwise trades per year across the whole economy. Higher turnover accelerates wealth reshuffling — yard-sale converges to monopoly faster; buy-and-hold accumulates faster." />
            <input type="range" min="200" max="32000" step="200" bind:value={params.tradesPerYear} on:change={run} />
          </label>
          <label>
            Monte Carlo runs: <span class="val">{params.monteCarloRuns}</span>
            <Tip text="Independent random seeds averaged into median and percentile bands. More runs narrow the bands (less sampling noise) but take longer; does not change the underlying dynamics." />
            <input type="range" min="5" max="200" step="5" bind:value={params.monteCarloRuns} on:change={run} />
          </label>
        </details>

        <details class="panel">
          <summary>Yard-sale mechanics</summary>
          <label>
            Wager fraction: <span class="val">{params.wagerFraction.toFixed(2)}</span>
            <Tip text="Fraction of the poorer agent's wealth staked each yard-sale trade. Larger wagers move more wealth per flip, so inequality rises faster when the mechanism blend is toward yard-sale." />
            <input type="range" min="0.01" max="0.5" step="0.01" bind:value={params.wagerFraction} on:change={run} />
          </label>
          <label>
            Rich-win bias: <span class="val">{params.richWinBias.toFixed(2)}</span>
            <Tip text="How much the wealthier agent is favored to win each coin flip (0 = fair). Positive bias speeds concentration by systematically transferring from poor to rich." />
            <input type="range" min="0" max="0.3" step="0.01" bind:value={params.richWinBias} on:change={run} />
          </label>
        </details>

        <details class="panel">
          <summary>Buy-and-hold mechanics</summary>
          <label>
            Acquisition size (&times; mean wealth): <span class="val">{params.buyHoldUnitFraction.toFixed(3)}</span>
            <Tip text="Size of each buy-and-hold acquisition as a fraction of mean wealth. Larger units mean each preferential purchase moves more wealth to the chosen buyer, accelerating concentration." />
            <input type="range" min="0.001" max="0.05" step="0.001" bind:value={params.buyHoldUnitFraction} on:change={run} />
          </label>
          <label>
            Preferential attachment exponent: <span class="val">{params.preferentialAttachment.toFixed(2)}</span>
            <Tip text="Buyer selection weight ∝ wealth^exponent. 0 = equal chance for all; 1 = proportional to wealth; higher values strongly favor the rich. Raises top-end concentration under buy-and-hold." />
            <input type="range" min="0" max="3" step="0.1" bind:value={params.preferentialAttachment} on:change={run} />
          </label>
        </details>

        <details class="panel">
          <summary>Frictions</summary>
          <label>
            Spending rate (redistributed): <span class="val">{(params.spendingRate * 100).toFixed(1)}%/yr</span>
            <Tip text="Each year, this fraction of every agent's wealth is spent and redistributed equally to everyone else. A mild equalizer — higher values slow or reverse concentration." />
            <input type="range" min="0" max="0.2" step="0.005" bind:value={params.spendingRate} on:change={run} />
          </label>
          <label>
            Lost-key probability: <span class="val">{(params.lostKeyProb * 100).toFixed(1)}%/yr</span>
            <Tip text="Chance per agent per year of permanently losing keys (wealth removed from the system). Deflationary, not redistributive — can raise inequality among remaining holders." />
            <input type="range" min="0" max="0.05" step="0.001" bind:value={params.lostKeyProb} on:change={run} />
          </label>
          <label>
            Inheritance-split probability: <span class="val">{(params.inheritanceRate * 100).toFixed(1)}%/yr</span>
            <Tip text="Chance per agent per year that their wealth splits among new heir-agents. A strong equalizing force — higher rates keep Gini lower by breaking up large fortunes." />
            <input type="range" min="0" max="0.08" step="0.001" bind:value={params.inheritanceRate} on:change={run} />
          </label>
          <label>
            Heirs per split: <span class="val">{params.heirCount}</span>
            <Tip text="How many new agents receive equal shares when an inheritance split occurs. More heirs dilute each fortune further and strengthen the equalizing effect." />
            <input type="range" min="1" max="5" step="1" bind:value={params.heirCount} on:change={run} />
          </label>
        </details>

        <details class="panel">
          <summary>Redistribution (UBI-style, independent of BTC)</summary>
          <label>
            Redistribution tax rate: <span class="val">{(params.redistributionTaxRate * 100).toFixed(1)}%/yr</span>
            <Tip text="Annual tax on wealth above the threshold, split equally among all agents (UBI-style). Independent of monetary regime. At ~1–2× mean this strongly compresses inequality; at high multiples few agents are taxed." />
            <input type="range" min="0" max="0.5" step="0.01" bind:value={params.redistributionTaxRate} on:change={run} />
          </label>
          <label class:disabled={params.redistributionTaxRate <= 0}>
            Tax threshold (&times; mean wealth): <span class="val">{params.redistributionThresholdMult.toFixed(1)}&times;</span>
            <Tip text="Only wealth above this multiple of mean wealth is taxed. Has no effect while tax rate is 0. Lower thresholds tax more agents; values ≳3–5× often tax almost nobody in short runs." />
            <input
              type="range"
              min="1"
              max="5"
              step="0.1"
              disabled={params.redistributionTaxRate <= 0}
              bind:value={params.redistributionThresholdMult}
              on:change={run}
            />
          </label>
          {#if params.redistributionTaxRate <= 0}
            <p class="hint">Raise the tax rate above 0% to enable the threshold and see redistribution.</p>
          {/if}
        </details>

        <details class="panel">
          <summary>Money &amp; credit (fiat-side strength)</summary>
          <label>
            Fiat money growth (Cantillon effect): <span class="val">{(params.fiatMoneyGrowthRate * 100).toFixed(1)}%/yr</span>
            <Tip text="At full fiat strength, annual money injection to above-median holders (Cantillon: new money reaches asset owners first). Scales down as regime → bitcoin. Raises inequality under fiat-leaning regimes." />
            <input type="range" min="0" max="0.1" step="0.002" bind:value={params.fiatMoneyGrowthRate} on:change={run} />
          </label>
          <label>
            Credit leverage — fiat-side max: <span class="val">{params.creditLeverage.toFixed(2)}&times;</span>
            <Tip text="Max extra wager multiplier for above-median holders under pure fiat. Lets the rich stake more than their raw wealth in yard-sale trades, amplifying concentration when regime leans fiat." />
            <input type="range" min="0" max="2" step="0.05" bind:value={params.creditLeverage} on:change={run} />
          </label>
          <label>
            Credit leverage — bitcoin-side floor: <span class="val">{params.creditLeverageFloor.toFixed(2)}&times;</span>
            <Tip text="Minimum credit leverage that remains even under pure bitcoin. Lending shrinks but does not vanish — higher floor means more residual amplification of rich agents' wagers." />
            <input type="range" min="0" max="1" step="0.02" bind:value={params.creditLeverageFloor} on:change={run} />
          </label>
          <p class="hint">
            Lending doesn't disappear on a bitcoin standard, it shrinks — smaller amounts, shorter durations. The
            floor sets how much leverage remains available even at monetary regime = 1.
          </p>
        </details>

        <details class="panel">
          <summary>New entrants</summary>
          <label>
            New entrants / year: <span class="val">{params.entrantsPerYear}</span>
            <Tip text="New agents joining each year with fresh capital. Adds population and can dilute incumbent cohort shares — watch the cohort chart to see whether later entrants stay relevant." />
            <input type="range" min="0" max="100" step="1" bind:value={params.entrantsPerYear} on:change={run} />
          </label>
          <label>
            Entrant capital (&times; initial mean wealth): <span class="val">{params.entrantCapitalMult.toFixed(1)}&times;</span>
            <Tip text="Each entrant's fiat capital as a multiple of initial mean wealth. Richer entrants buy more units at entry and can slow incumbent dominance; poorer ones are diluted faster by price appreciation." />
            <input type="range" min="0.1" max="5" step="0.1" bind:value={params.entrantCapitalMult} on:change={run} />
          </label>
          <label>
            Price appreciation: <span class="val">{(params.priceAppreciationRate * 100).toFixed(1)}%/yr</span>
            <Tip text="Annual asset-price growth. Entrants convert fixed fiat capital at the current price, so higher appreciation means later cohorts buy fewer units and capture less wealth share over time." />
            <input type="range" min="0" max="0.3" step="0.01" bind:value={params.priceAppreciationRate} on:change={run} />
          </label>
        </details>
        </div>

        <div class="run-area">
          <button class="run-btn" on:click={run} disabled={running}>{running ? 'Running…' : 'Re-run Monte Carlo'}</button>
          {#if running}
            <div class="progress">
              <div class="progress-track">
                <div class="progress-bar" style="width: {progress * 100}%"></div>
              </div>
              <span class="progress-pct">{Math.round(progress * 100)}%</span>
              <button type="button" class="cancel-btn" on:click={cancelRun}>Cancel</button>
            </div>
          {/if}
        </div>
      </div>

      <div class="charts">
        {#if result}
          <BandChart
            title="Gini coefficient over time (median + 10–90th pct band)"
            tip="Overall inequality from 0 (everyone equal) to 1 (one agent holds everything). Solid line = median across Monte Carlo runs; gray band = 10th–90th percentile. Rising curves mean concentration is compounding under your current settings."
            years={result.years}
            p10={result.gini.p10}
            p50={result.gini.p50}
            p90={result.gini.p90}
            yMax={1}
            yFormat={(v) => v.toFixed(2)}
            mainLabel="Gini"
          />
          <BandChart
            title="Top 1% and 10% share of total wealth"
            tip="Fraction of total wealth held by the richest 1% (solid, with gray 10–90 band) and richest 10% (second line). A more top-heavy view than Gini — useful for seeing extreme concentration."
            years={result.years}
            p10={result.top1.p10}
            p50={result.top1.p50}
            p90={result.top1.p90}
            yMax={1}
            yFormat={(v) => (v * 100).toFixed(0) + '%'}
            color="#e57373"
            mainLabel="Top 1%"
            extraSeries={[
              { label: 'Top 10%', values: result.top10.p50, color: '#ffb74d', dashed: false },
            ]}
          />
          <BandChart
            title="Effective number of holders (1 / HHI)"
            tip="Inverse Herfindahl–Hirschman index: how many equal-sized holders would match the observed concentration. Starts near the population size and falls toward 1 as wealth monopolizes. Falling = fewer agents matter."
            years={result.years}
            p10={result.effectiveHolders.p10}
            p50={result.effectiveHolders.p50}
            p90={result.effectiveHolders.p90}
            yFormat={(v) => v.toFixed(0)}
            color="#4dd0e1"
            mainLabel="Effective holders"
          />
          <BandChart
            title="Cohort share of total wealth over time (dashed, by entry year)"
            tip="Each dashed line is the share of total wealth held by agents who entered in a given year (founding cohort vs later entrants). Shows whether later cohorts stay relevant or get diluted by price appreciation and incumbent advantage."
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
        <div class="controls-scroll">
        <details class="panel" open>
          <summary>Sweep setup</summary>
          <label>
            Parameter to sweep
            <Tip text="Which Simulation-tab parameter to vary across discrete points while holding all other sliders fixed." />
            <select bind:value={sweepParam}>
              <option value="tradesPerYear">Trades / year</option>
              <option value="numAgents">Number of agents</option>
              <option value="wagerFraction">Wager fraction (yard-sale)</option>
            </select>
          </label>
          <label>
            Threshold metric
            <Tip text="Inequality metric watched for the first crossing of your threshold — Gini (overall inequality), top-1% share, or top-10% share. Top-10% rises sooner and is often more informative at short horizons." />
            <select bind:value={sweepMetric}>
              <option value="gini">Gini coefficient</option>
              <option value="top1Share">Top 1% share</option>
              <option value="top10Share">Top 10% share</option>
            </select>
          </label>
          <label>
            Threshold value: <span class="val">{sweepThreshold.toFixed(2)}</span>
            <Tip text="Target level the metric must reach. The chart reports median years until first crossing; higher thresholds usually take longer (or may never be reached within the horizon). Top-10% share typically starts near ~0.1 under equal wealth." />
            <input type="range" min="0.1" max="0.99" step="0.01" bind:value={sweepThreshold} />
          </label>
          <label>
            Runs per point: <span class="val">{sweepRunsPerPoint}</span>
            <Tip text="Monte Carlo runs at each sweep point. More runs stabilize the median years-to-threshold estimate but increase runtime." />
            <input type="range" min="5" max="50" step="5" bind:value={sweepRunsPerPoint} />
          </label>
          <p class="hint">
            Sweeps hold all other sliders (from the Simulation tab) fixed at their current values, and report the
            median simulated year at which the chosen metric first crosses your threshold.
          </p>
        </details>
        </div>
        <div class="run-area">
          <button class="run-btn" on:click={runSweep} disabled={sweepRunning}>
            {sweepRunning ? 'Running…' : 'Run sensitivity sweep'}
          </button>
          {#if sweepRunning}
            <div class="progress">
              <div class="progress-track">
                <div class="progress-bar" style="width: {sweepProgress * 100}%"></div>
              </div>
              <span class="progress-pct">{Math.round(sweepProgress * 100)}%</span>
              <button type="button" class="cancel-btn" on:click={cancelSweep}>Cancel</button>
            </div>
          {/if}
        </div>
      </div>
      <div class="charts">
        {#if sweepResult}
          <SweepChart
            title={sweepTitle(sweepMetric, sweepThreshold)}
            tip="Median simulated years until the chosen metric first hits your threshold, at each value of the swept parameter. Lower means concentration arrives faster. Gray dots just above the horizon mean the threshold was never reached within that window (and are not connected by the line)."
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
        <li><strong>Redistribution tax</strong> is your explicit UBI lever — skims wealth above a multiple of mean wealth and splits it equally among everyone, independent of the monetary regime slider. The threshold only matters when the tax rate is above zero; very high multiples often tax almost nobody in short runs.</li>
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
  :global(html),
  :global(body) {
    height: 100%;
    overflow: hidden;
  }
  :global(body) {
    margin: 0;
    background: #0e0e11;
    color: #e8e8ec;
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  :global(#app) {
    height: 100%;
    min-height: 0;
    max-height: 100%;
    width: 100%;
    max-width: none;
    margin: 0;
    border: none;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
  }
  main {
    max-width: 1200px;
    width: 100%;
    margin: 0 auto;
    padding: 20px 16px 12px;
    box-sizing: border-box;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  header {
    flex-shrink: 0;
  }
  header h1 {
    font-size: 22px;
    margin: 0 0 16px;
    color: #e8e8ec;
    letter-spacing: normal;
    font-weight: 600;
  }
  .tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 16px;
    border-bottom: 1px solid #2a2a30;
    flex-shrink: 0;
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
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: 1fr;
      grid-template-rows: minmax(220px, 40%) 1fr;
    }
  }
  .controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    overflow: hidden;
  }
  .controls-scroll {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-right: 4px;
  }
  .controls .panel {
    background: #17171c;
    border-radius: 10px;
    padding: 0;
    overflow: visible;
  }
  .controls .panel summary {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #7a7a84;
    padding: 10px 14px;
    cursor: pointer;
    list-style: none;
    display: flex;
    align-items: center;
    gap: 8px;
    user-select: none;
  }
  .controls .panel summary::-webkit-details-marker {
    display: none;
  }
  .controls .panel summary::before {
    content: '';
    width: 0;
    height: 0;
    border-left: 5px solid #7a7a84;
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    transition: transform 0.12s ease;
    flex-shrink: 0;
  }
  .controls .panel[open] > summary::before {
    transform: rotate(90deg);
  }
  .controls .panel summary:hover {
    color: #cfcfd6;
  }
  .controls .panel summary:hover::before {
    border-left-color: #cfcfd6;
  }
  .controls .panel[open] > summary {
    margin-bottom: 2px;
  }
  .controls .panel > :not(summary) {
    margin-left: 14px;
    margin-right: 14px;
  }
  .controls .panel > :not(summary):last-child {
    margin-bottom: 12px;
  }
  .run-area {
    flex-shrink: 0;
    padding: 10px 0 4px;
    background: linear-gradient(to bottom, transparent, #0e0e11 12px);
    z-index: 5;
  }
  label {
    display: block;
    font-size: 12px;
    color: #cfcfd6;
    margin-bottom: 10px;
    text-align: left;
  }
  label.disabled {
    opacity: 0.45;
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
  input[type='range']:disabled {
    cursor: not-allowed;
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
  .progress {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
  }
  .progress-track {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: #2a2a30;
    overflow: hidden;
  }
  .progress-bar {
    height: 100%;
    background: #f7931a;
    border-radius: 4px;
    transition: width 0.1s linear;
  }
  .progress-pct {
    font-size: 11px;
    color: #9a9aa4;
    min-width: 2.5em;
    text-align: right;
  }
  .cancel-btn {
    background: transparent;
    border: 1px solid #5a5a64;
    color: #cfcfd6;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 11px;
    cursor: pointer;
  }
  .cancel-btn:hover {
    border-color: #e57373;
    color: #e57373;
  }
  .charts {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    padding-right: 4px;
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
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-right: 4px;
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
