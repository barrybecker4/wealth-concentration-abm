<script lang="ts">
  export let text: string

  function keepFocus(e: MouseEvent) {
    e.preventDefault()
  }
</script>

<span class="tip">
  <button type="button" class="tip-btn" aria-label="Parameter info" tabindex="0" on:click={keepFocus} on:mousedown={keepFocus}>?</button>
  <span class="tip-bubble" role="tooltip">{text}</span>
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
    position: absolute;
    left: calc(100% + 8px);
    top: 50%;
    transform: translateY(-50%) translateX(-4px);
    width: max-content;
    max-width: 260px;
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
    z-index: 50;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
      opacity 0.12s ease,
      transform 0.12s ease,
      visibility 0.12s;
  }
  .tip-bubble::before {
    content: '';
    position: absolute;
    right: 100%;
    top: 50%;
    transform: translateY(-50%);
    border: 5px solid transparent;
    border-right-color: #3a3a44;
  }
  .tip:hover .tip-bubble,
  .tip:focus-within .tip-bubble {
    opacity: 1;
    visibility: visible;
    transform: translateY(-50%) translateX(0);
  }
  .tip:hover,
  .tip:focus-within {
    z-index: 60;
  }
  @media (max-width: 900px) {
    .tip-bubble {
      left: 50%;
      right: auto;
      top: auto;
      bottom: calc(100% + 8px);
      transform: translateX(-50%) translateY(4px);
      max-width: min(260px, 70vw);
    }
    .tip-bubble::before {
      right: auto;
      left: 50%;
      top: 100%;
      transform: translateX(-50%);
      border: 5px solid transparent;
      border-top-color: #3a3a44;
    }
    .tip:hover .tip-bubble,
    .tip:focus-within .tip-bubble {
      transform: translateX(-50%) translateY(0);
    }
  }
</style>
