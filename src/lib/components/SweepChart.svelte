<script lang="ts">
  import ChartFrame from './ChartFrame.svelte'
  import type { SweepPoint } from '../sim'

  export let points: SweepPoint[] = []
  export let xLabel = ''
  export let title = ''
  export let tip = ''
  export let color = '#f7931a'
  export let horizon = 30

  let canvasEl: HTMLCanvasElement
  let hoverIdx: number | null = null
  let tipX = 0
  let tipY = 0
  let tipFlip = false

  const W = 560
  const H = 220
  const padL = 46
  const padR = 12
  const padT = 16
  const padB = 32

  function draw() {
    if (!canvasEl || points.length === 0) return
    const ctx = canvasEl.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, W, H)

    const xs = points.map((p) => p.paramValue)
    const xMin = Math.min(...xs)
    const xMax = Math.max(...xs)
    const yMax = horizon

    const xScale = (v: number) => padL + ((v - xMin) / (xMax - xMin || 1)) * (W - padL - padR)
    const yScale = (v: number) => H - padB - (v / yMax) * (H - padT - padB)

    ctx.strokeStyle = 'rgba(120,120,130,0.15)'
    ctx.fillStyle = 'rgba(120,120,130,0.8)'
    ctx.font = '10px system-ui, sans-serif'
    for (let g = 0; g <= 4; g++) {
      const v = (yMax / 4) * g
      const y = yScale(v)
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(W - padR, y)
      ctx.stroke()
      ctx.fillText(v.toFixed(0), 2, y + 3)
    }
    for (let i = 0; i < points.length; i++) {
      if (i % Math.ceil(points.length / 6) !== 0 && i !== points.length - 1) continue
      const x = xScale(points[i].paramValue)
      ctx.fillText(points[i].paramValue.toFixed(2), x - 10, H - 16)
    }
    ctx.fillText(xLabel, W / 2 - 20, H - 2)

    ctx.beginPath()
    let started = false
    for (const p of points) {
      const y = p.medianYearsToThreshold === null ? yMax : p.medianYearsToThreshold
      const x = xScale(p.paramValue)
      const yy = yScale(y)
      if (!started) {
        ctx.moveTo(x, yy)
        started = true
      } else {
        ctx.lineTo(x, yy)
      }
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()

    for (const p of points) {
      const y = p.medianYearsToThreshold === null ? yMax : p.medianYearsToThreshold
      const x = xScale(p.paramValue)
      const yy = yScale(y)
      ctx.beginPath()
      ctx.arc(x, yy, p.medianYearsToThreshold === null ? 2 : 3.5, 0, Math.PI * 2)
      ctx.fillStyle = p.medianYearsToThreshold === null ? 'rgba(120,120,130,0.6)' : color
      ctx.fill()
    }

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length) {
      const p = points[hoverIdx]
      const hx = xScale(p.paramValue)
      const hy = yScale(p.medianYearsToThreshold === null ? yMax : p.medianYearsToThreshold)
      ctx.beginPath()
      ctx.moveTo(hx, padT)
      ctx.lineTo(hx, H - padB)
      ctx.strokeStyle = 'rgba(220, 220, 230, 0.35)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(hx, hy, 4.5, 0, Math.PI * 2)
      ctx.fillStyle = p.medianYearsToThreshold === null ? 'rgba(120,120,130,0.8)' : color
      ctx.fill()
      ctx.strokeStyle = '#1a1a1f'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  }

  function onMove(e: MouseEvent) {
    if (!canvasEl || points.length === 0) {
      hoverIdx = null
      return
    }
    const rect = canvasEl.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    if (x < padL || x > W - padR) {
      hoverIdx = null
      return
    }

    const xs = points.map((p) => p.paramValue)
    const xMin = Math.min(...xs)
    const xMax = Math.max(...xs)
    const xVal = xMin + ((x - padL) / (W - padL - padR || 1)) * (xMax - xMin)

    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(points[i].paramValue - xVal)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    }
    hoverIdx = best
    tipX = e.clientX - rect.left
    tipY = e.clientY - rect.top
    tipFlip = tipX > rect.width * 0.62
  }

  function onLeave() {
    hoverIdx = null
  }

  $: hoverPoint = hoverIdx !== null ? points[hoverIdx] : null
  $: points, canvasEl, hoverIdx, draw()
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
    {#if hoverPoint}
      <div
        class="hover-tip"
        class:flip={tipFlip}
        style="left: {tipX}px; top: {tipY}px"
      >
        <div class="hover-x">{xLabel}: {hoverPoint.paramValue}</div>
        <div class="hover-row">
          <span class="swatch" style="background:{hoverPoint.medianYearsToThreshold === null ? '#7a7a84' : color}"></span>
          <span class="hover-label">Years to threshold</span>
          <span class="hover-val">
            {hoverPoint.medianYearsToThreshold === null
              ? 'not reached'
              : hoverPoint.medianYearsToThreshold.toFixed(1)}
          </span>
        </div>
      </div>
    {/if}
  </div>
  <div class="note">Dots at the top = threshold not reached within the {horizon}-year horizon.</div>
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
    min-width: 140px;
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
  .note {
    font-size: 10px;
    color: #7a7a84;
    padding: 2px 2px 4px;
  }
</style>
