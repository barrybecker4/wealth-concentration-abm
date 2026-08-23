<script lang="ts">
  export let title = ''
</script>

<div class="chart-wrap">
  {#if title}<div class="chart-title">{title}</div>{/if}
  <slot />
</div>

<style>
  .chart-wrap {
    background: var(--panel-bg, #1a1a1f);
    border-radius: 10px;
    padding: 10px 12px 6px;
  }
  .chart-title {
    font-size: 12px;
    font-weight: 600;
    color: #cfcfd6;
    margin-bottom: 4px;
  }
  .chart-wrap :global(canvas) {
    width: 100%;
    height: auto;
    display: block;
  }
</style>
