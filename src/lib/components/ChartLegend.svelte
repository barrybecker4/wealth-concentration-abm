<script lang="ts">
  export let items: { label: string; color: string }[] = []
</script>

{#if items.length > 0}
  <div class="legend">
    {#each items as item}
      <span class="legend-item"><span class="dot" style="background:{item.color}"></span>{item.label}</span>
    {/each}
  </div>
{/if}

<style>
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding: 4px 2px 2px;
    font-size: 10px;
    color: #9a9aa4;
  }
  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }
</style>
