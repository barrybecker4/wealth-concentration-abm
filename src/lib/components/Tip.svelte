<script lang="ts">
  import { tick } from 'svelte'

  export let text: string
  /** "bottom" under the icon; "right" to the side (falls back to bottom if it won't fit). */
  export let placement: 'right' | 'bottom' = 'bottom'

  let tipEl: HTMLSpanElement
  let bubbleEl: HTMLSpanElement
  let open = false
  let place: 'bottom' | 'right' | 'top' = 'bottom'
  let left = 0
  let top = 0
  let arrowLeft = 0
  let posGen = 0

  function keepFocus(e: MouseEvent) {
    e.preventDefault()
  }

  async function positionBubble() {
    if (!tipEl || !bubbleEl) return
    const btn = tipEl.querySelector('.tip-btn') as HTMLElement | null
    if (!btn) return

    const id = ++posGen
    const pad = 8
    const gap = 8
    const btnRect = btn.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const maxW = Math.min(280, vw - pad * 2)

    open = true
    place = placement === 'right' ? 'right' : 'bottom'
    left = -9999
    top = -9999
    await tick()
    if (id !== posGen) return

    bubbleEl.style.maxWidth = `${maxW}px`
    const bw = bubbleEl.offsetWidth
    const bh = bubbleEl.offsetHeight

    let nextPlace: 'bottom' | 'right' | 'top' = placement === 'right' ? 'right' : 'bottom'
    if (nextPlace === 'right' && btnRect.right + gap + bw > vw - pad) {
      nextPlace = 'bottom'
    }
    if (nextPlace === 'bottom' && btnRect.bottom + gap + bh > vh - pad && btnRect.top - gap - bh >= pad) {
      nextPlace = 'top'
    }

    let x = 0
    let y = 0
    if (nextPlace === 'right') {
      x = btnRect.right + gap
      y = btnRect.top + btnRect.height / 2 - bh / 2
    } else if (nextPlace === 'top') {
      x = btnRect.left + btnRect.width / 2 - bw / 2
      y = btnRect.top - gap - bh
    } else {
      x = btnRect.left + btnRect.width / 2 - bw / 2
      y = btnRect.bottom + gap
    }

    x = Math.min(Math.max(pad, x), vw - pad - bw)
    y = Math.min(Math.max(pad, y), vh - pad - bh)

    const anchorX = btnRect.left + btnRect.width / 2 - x
    arrowLeft = Math.min(Math.max(12, anchorX), Math.max(12, bw - 12))
    place = nextPlace
    left = x
    top = y
  }

  function onLeave() {
    posGen++
    open = false
  }
</script>

<span
  class="tip"
  bind:this={tipEl}
  on:mouseenter={positionBubble}
  on:focusin={positionBubble}
  on:mouseleave={onLeave}
  on:focusout={onLeave}
>
  <button type="button" class="tip-btn" aria-label="More info" tabindex="0" on:click={keepFocus} on:mousedown={keepFocus}
    >?</button
  >
  <span
    class="tip-bubble"
    class:open
    class:place-bottom={place === 'bottom'}
    class:place-top={place === 'top'}
    class:place-right={place === 'right'}
    role="tooltip"
    bind:this={bubbleEl}
    style="left: {left}px; top: {top}px; --arrow-left: {arrowLeft}px"
  >
    {text}
  </span>
</span>

<style>
  .tip {
    position: relative;
    display: inline-flex;
    vertical-align: middle;
    margin-left: 4px;
  }
  .tip-btn {
    width: 14px;
    height: 14px;
    padding: 0;
    border-radius: 50%;
    border: 1px solid #5a5a64;
    background: #222228;
    color: #9a9aa4;
    font-size: 9px;
    font-weight: 700;
    line-height: 1;
    cursor: help;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .tip-btn:hover,
  .tip-btn:focus-visible {
    border-color: #f7931a;
    color: #f7931a;
    outline: none;
  }
  .tip-bubble {
    position: fixed;
    width: max-content;
    max-width: min(280px, calc(100vw - 16px));
    padding: 8px 10px;
    border-radius: 8px;
    background: #1c1c22;
    border: 1px solid #3a3a44;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    color: #d4d4dc;
    font-size: 11px;
    font-weight: 400;
    line-height: 1.45;
    text-align: left;
    text-transform: none;
    letter-spacing: normal;
    z-index: 1000;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
      opacity 0.12s ease,
      visibility 0.12s;
  }
  .tip-bubble.open {
    opacity: 1;
    visibility: visible;
  }
  .tip-bubble::before {
    content: '';
    position: absolute;
    border: 5px solid transparent;
  }
  .tip-bubble.place-bottom::before {
    left: var(--arrow-left, 50%);
    bottom: 100%;
    transform: translateX(-50%);
    border-bottom-color: #3a3a44;
  }
  .tip-bubble.place-top::before {
    left: var(--arrow-left, 50%);
    top: 100%;
    transform: translateX(-50%);
    border-top-color: #3a3a44;
  }
  .tip-bubble.place-right::before {
    right: 100%;
    top: 50%;
    transform: translateY(-50%);
    border-right-color: #3a3a44;
  }
</style>
