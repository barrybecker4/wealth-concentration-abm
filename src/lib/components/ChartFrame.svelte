<script lang="ts">
  import Tip from './Tip.svelte'

  export let title = ''
  export let tip = ''
</script>

<div class="chart-wrap">
  {#if title}
    <div class="chart-title">
      {title}{#if tip}<Tip text={tip} placement="bottom" />{/if}
    </div>
  {/if}
  <slot />
</div>

<style>
  .chart-wrap {
    background: var(--panel-bg, #1a1a1f);
    border-radius: 10px;
    padding: 10px 12px 6px;
    overflow: visible;
  }
  .chart-title {
    font-size: 12px;
    font-weight: 600;
    color: #cfcfd6;
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .chart-wrap :global(canvas) {
    width: 100%;
    height: auto;
    display: block;
  }
</style>
