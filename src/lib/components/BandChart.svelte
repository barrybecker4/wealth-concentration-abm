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
  const W = 560
  const H = 260
  const padL = 46
  const padR = 12
  const padT = 16
  const padB = 28

  function seriesVisible(c: string) {
    return c !== 'transparent' && c !== 'rgba(0,0,0,0)' && c !== '#00000000'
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

    const xScale = (i: number) => padL + (i / Math.max(1, years.length - 1)) * (W - padL - padR)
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
  }

  $: legendItems =
    mainLabel && seriesVisible(color)
      ? [{ label: mainLabel, color }, ...extraSeries]
      : extraSeries

  $: years, p10, p50, p90, extraSeries, color, yMax, canvasEl, draw()
</script>

<ChartFrame {title} {tip}>
  <canvas bind:this={canvasEl} width={W} height={H}></canvas>
  <ChartLegend items={legendItems} />
</ChartFrame>
