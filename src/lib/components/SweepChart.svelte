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
  }

  $: points, draw()
</script>

<ChartFrame {title} {tip}>
  <canvas bind:this={canvasEl} width={W} height={H}></canvas>
  <div class="note">Dots at the top = threshold not reached within the {horizon}-year horizon.</div>
</ChartFrame>

<style>
  .note {
    font-size: 10px;
    color: #7a7a84;
    padding: 2px 2px 4px;
  }
</style>
