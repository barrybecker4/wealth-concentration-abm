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
  const padR = 18
  const padT = 16
  const padB = 32
  /** Extra headroom above horizon so "not reached" dots sit just above the top tick. */
  const yHeadroom = 1.1

  function formatParam(v: number): string {
    if (Number.isInteger(v) || Math.abs(v - Math.round(v)) < 1e-9) {
      const n = Math.round(v)
      return Math.abs(n) >= 1000 ? n.toLocaleString('en-US') : String(n)
    }
    const s = v.toFixed(2)
    return s.replace(/\.?0+$/, '') || '0'
  }

  function xAt(i: number) {
    return padL + (i / Math.max(1, points.length - 1)) * (W - padL - padR)
  }

  function yScale(v: number) {
    const yCeiling = horizon * yHeadroom
    return H - padB - (v / yCeiling) * (H - padT - padB)
  }

  function pointY(p: SweepPoint) {
    // Just above the horizon grid line (not at the canvas top).
    return p.medianYearsToThreshold === null ? horizon * 1.045 : p.medianYearsToThreshold
  }

  function pickXTicks(): number[] {
    if (points.length === 0) return []
    if (points.length <= 7) return points.map((_, i) => i)

    const maxTicks = 6
    const idxs: number[] = [0]
    for (let t = 1; t < maxTicks - 1; t++) {
      idxs.push(Math.round((t / (maxTicks - 1)) * (points.length - 1)))
    }
    idxs.push(points.length - 1)
    return [...new Set(idxs)]
  }

  function draw() {
    if (!canvasEl || points.length === 0) return
    const ctx = canvasEl.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, W, H)

    ctx.strokeStyle = 'rgba(120,120,130,0.15)'
    ctx.fillStyle = 'rgba(120,120,130,0.8)'
    ctx.font = '10px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.lineWidth = 1
    for (let g = 0; g <= 4; g++) {
      const v = (horizon / 4) * g
      const y = yScale(v)
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(W - padR, y)
      ctx.stroke()
      ctx.fillText(v.toFixed(0), 2, y + 3)
    }

    const tickIdxs = pickXTicks()
    for (let t = 0; t < tickIdxs.length; t++) {
      const i = tickIdxs[t]
      const x = xAt(i)
      const label = formatParam(points[i].paramValue)
      ctx.textAlign = t === 0 ? 'left' : t === tickIdxs.length - 1 ? 'right' : 'center'
      ctx.fillText(label, x, H - 16)
    }
    ctx.textAlign = 'center'
    ctx.fillText(xLabel, (padL + W - padR) / 2, H - 2)
    ctx.textAlign = 'left'

    // Connect only consecutive reached points — skip / break on nulls.
    ctx.beginPath()
    let penDown = false
    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      if (p.medianYearsToThreshold === null) {
        penDown = false
        continue
      }
      const x = xAt(i)
      const yy = yScale(p.medianYearsToThreshold)
      if (!penDown) {
        ctx.moveTo(x, yy)
        penDown = true
      } else {
        ctx.lineTo(x, yy)
      }
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()

    for (let i = 0; i < points.length; i++) {
      const p = points[i]
      const x = xAt(i)
      const yy = yScale(pointY(p))
      const missed = p.medianYearsToThreshold === null
      ctx.beginPath()
      ctx.arc(x, yy, missed ? 2.5 : 3.5, 0, Math.PI * 2)
      ctx.fillStyle = missed ? 'rgba(120,120,130,0.7)' : color
      ctx.fill()
    }

    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length) {
      const p = points[hoverIdx]
      const hx = xAt(hoverIdx)
      const hy = yScale(pointY(p))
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

    const t = (x - padL) / (W - padL - padR || 1)
    const idx = Math.round(t * (points.length - 1))
    hoverIdx = Math.max(0, Math.min(points.length - 1, idx))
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
        <div class="hover-x">{xLabel}: {formatParam(hoverPoint.paramValue)}</div>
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
  <div class="note">
    Gray dots just above {horizon} = threshold not reached within the {horizon}-year horizon.
  </div>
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
