<script lang="ts">
  import EqBar from "./EqBar.svelte";
  export let values: number[] = [];
  export let labels: string[] = [];
  export let compensation: number[] = [];
  import { createEventDispatcher } from "svelte";
  const dispatch = createEventDispatcher<{ change: { index: number; value: number } }>();
  const COLORS = [
    "var(--band-0)",
    "var(--band-1)",
    "var(--band-2)",
    "var(--band-3)",
    "var(--band-4)",
    "var(--band-5)",
    "var(--band-6)",
    "var(--band-7)",
    "var(--band-8)",
    "var(--band-9)",
  ];
</script>

<div class="rack">
  {#each values as v, i}
    <EqBar
      value={v}
      label={labels[i] ?? `Band ${i + 1}`}
      color={COLORS[i]}
      index={i}
      compensation={compensation[i] ?? 0}
      on:change={(e) => dispatch("change", e.detail)}
    />
  {/each}
</div>

<style>
  .rack {
    display: flex;
    justify-content: center;
    align-items: stretch;
    gap: 14px;
    height: 100%;
    min-height: 180px;
    padding: 12px 6px;
  }
</style>
