<script lang="ts">
  import ChartFrame from './ChartFrame.svelte'
  import ChartLegend from './ChartLegend.svelte'

  export let years: number[] = []
  export let p10: number[] = []
  export let p50: number[] = []
  export let p90: number[] = []
  export let title = ''
  export let tip = ''
  export let color = '#f7931a'
  export let mainLabel = ''
  export let yMax: number | null = null
  export let yFormat: (v: number) => string = (v) => v.toFixed(2)
  export let extraSeries: { label: string; values: number[]; color: string; dashed?: boolean }[] = []

  let canvasEl: HTMLCanvasElement
  let hoverIdx: number | null = null
  let tipX = 0
  let tipY = 0
  let tipFlip = false

  const W = 560
  const H = 260
  const padL = 46
  const padR = 12
  const padT = 16
  const padB = 28

  function seriesVisible(c: string) {
    return c !== 'transparent' && c !== 'rgba(0,0,0,0)' && c !== '#00000000'
  }

  function xScale(i: number) {
    return padL + (i / Math.max(1, years.length - 1)) * (W - padL - padR)
  }

  function draw() {
    if (!canvasEl || years.length === 0) return
    const ctx = canvasEl.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, W, H)

    const allVals = [...p10, ...p50, ...p90, ...extraSeries.flatMap((s) => s.values)]
    const maxVal = yMax ?? Math.max(0.001, ...allVals) * 1.1
    const minVal = 0
    const showMain = seriesVisible(color)
    const yScale = (v: number) => H - padB - ((v - minVal) / (maxVal - minVal || 1)) * (H - padT - padB)

    // grid + axis labels
    ctx.strokeStyle = 'rgba(120,120,130,0.15)'
    ctx.fillStyle = 'rgba(120,120,130,0.8)'
    ctx.font = '10px system-ui, sans-serif'
    ctx.lineWidth = 1
    const gridLines = 4
    for (let g = 0; g <= gridLines; g++) {
      const v = (maxVal / gridLines) * g
      const y = yScale(v)
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(W - padR, y)
      ctx.stroke()
      ctx.fillText(yFormat(v), 2, y + 3)
    }
    const xTicks = Math.min(6, years.length)
    for (let t = 0; t < xTicks; t++) {
      const idx = Math.round((t / (xTicks - 1 || 1)) * (years.length - 1))
      const x = xScale(idx)
      ctx.fillText(String(years[idx]), x - 6, H - 8)
    }

    // Gray 10–90 band (hex+'26' was ~15% opacity and nearly invisible for thin Gini spreads)
    if (showMain && p10.length === years.length && p90.length === years.length) {
      ctx.beginPath()
      ctx.moveTo(xScale(0), yScale(p90[0]))
      for (let i = 1; i < years.length; i++) ctx.lineTo(xScale(i), yScale(p90[i]))
      for (let i = years.length - 1; i >= 0; i--) ctx.lineTo(xScale(i), yScale(p10[i]))
      ctx.closePath()
      ctx.fillStyle = 'rgba(160, 160, 175, 0.35)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(160, 160, 175, 0.6)'
      ctx.lineWidth = 1
      ctx.stroke()
    }

    // median line
    if (showMain && p50.length === years.length) {
      ctx.beginPath()
      ctx.moveTo(xScale(0), yScale(p50[0]))
      for (let i = 1; i < years.length; i++) ctx.lineTo(xScale(i), yScale(p50[i]))
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.stroke()
    }

    // extra series (e.g. top-10% share, cohort shares)
    for (const s of extraSeries) {
      ctx.beginPath()
      ctx.moveTo(xScale(0), yScale(s.values[0]))
      for (let i = 1; i < s.values.length; i++) ctx.lineTo(xScale(i), yScale(s.values[i]))
      ctx.strokeStyle = s.color
      ctx.lineWidth = 1.5
      ctx.setLineDash(s.dashed === false ? [] : [4, 3])
      ctx.stroke()
      ctx.setLineDash([])
    }

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < years.length) {
      const hx = xScale(hoverIdx)
      ctx.beginPath()
      ctx.moveTo(hx, padT)
      ctx.lineTo(hx, H - padB)
      ctx.strokeStyle = 'rgba(220, 220, 230, 0.35)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.stroke()
      ctx.setLineDash([])

      if (showMain && p50.length === years.length) {
        drawDot(ctx, hx, yScale(p50[hoverIdx]), color)
      }
      for (const s of extraSeries) {
        if (hoverIdx < s.values.length) drawDot(ctx, hx, yScale(s.values[hoverIdx]), s.color)
      }
    }
  }

  function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, fill: string) {
    ctx.beginPath()
    ctx.arc(x, y, 3.5, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = '#1a1a1f'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  function onMove(e: MouseEvent) {
    if (!canvasEl || years.length === 0) {
      hoverIdx = null
      return
    }
    const rect = canvasEl.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    if (x < padL || x > W - padR) {
      hoverIdx = null
      return
    }
    const t = (x - padL) / (W - padL - padR || 1)
    hoverIdx = Math.max(0, Math.min(years.length - 1, Math.round(t * (years.length - 1))))
    tipX = e.clientX - rect.left
    tipY = e.clientY - rect.top
    tipFlip = tipX > rect.width * 0.62
  }

  function onLeave() {
    hoverIdx = null
  }

  $: showMain = seriesVisible(color)
  $: legendItems =
    mainLabel && showMain && extraSeries.length > 0
      ? [{ label: mainLabel, color }, ...extraSeries]
      : extraSeries

  $: tipRows =
    hoverIdx === null
      ? []
      : [
          ...(showMain && p50[hoverIdx] !== undefined
            ? [
                {
                  label: mainLabel || 'Median',
                  color,
                  value: yFormat(p50[hoverIdx]),
                  sub:
                    p10[hoverIdx] !== undefined && p90[hoverIdx] !== undefined
                      ? `10–90: ${yFormat(p10[hoverIdx])} – ${yFormat(p90[hoverIdx])}`
                      : '',
                },
              ]
            : []),
          ...extraSeries
            .filter((s) => s.values[hoverIdx!] !== undefined)
            .map((s) => ({
              label: s.label,
              color: s.color,
              value: yFormat(s.values[hoverIdx!]),
              sub: '',
            })),
        ]

  $: years, p10, p50, p90, extraSeries, color, yMax, canvasEl, hoverIdx, draw()
</script>

<ChartFrame {title} {tip}>
  <div class="chart-area">
    <canvas
      bind:this={canvasEl}
      width={W}
      height={H}
      on:mousemove={onMove}
      on:mouseleave={onLeave}
    ></canvas>
    {#if hoverIdx !== null && tipRows.length > 0}
      <div
        class="hover-tip"
        class:flip={tipFlip}
        style="left: {tipX}px; top: {tipY}px"
      >
        <div class="hover-x">Year {years[hoverIdx]}</div>
        {#each tipRows as row}
          <div class="hover-row">
            <span class="swatch" style="background:{row.color}"></span>
            <span class="hover-label">{row.label}</span>
            <span class="hover-val">{row.value}</span>
          </div>
          {#if row.sub}
            <div class="hover-sub">{row.sub}</div>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
  <ChartLegend items={legendItems} />
</ChartFrame>

<style>
  .chart-area {
    position: relative;
  }
  .chart-area :global(canvas) {
    cursor: crosshair;
  }
  .hover-tip {
    position: absolute;
    pointer-events: none;
    z-index: 10;
    min-width: 120px;
    padding: 7px 9px;
    border-radius: 7px;
    background: #1c1c22;
    border: 1px solid #3a3a44;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
    color: #d4d4dc;
    font-size: 11px;
    line-height: 1.35;
    transform: translate(14px, -50%);
  }
  .hover-tip.flip {
    transform: translate(calc(-100% - 14px), -50%);
  }
  .hover-x {
    font-weight: 600;
    color: #f0f0f4;
    margin-bottom: 4px;
  }
  .hover-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .swatch {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .hover-label {
    flex: 1;
    color: #9a9aa4;
  }
  .hover-val {
    font-variant-numeric: tabular-nums;
    color: #e8e8ec;
    font-weight: 600;
  }
  .hover-sub {
    margin: 1px 0 3px 14px;
    font-size: 10px;
    color: #7a7a84;
  }
</style>
