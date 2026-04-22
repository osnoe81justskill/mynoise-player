<script lang="ts">
  import EqBar from "./EqBar.svelte";
  export let values: number[] = [];
  export let labels: string[] = [];
  export let compensation: number[] = [];
  export let muted: boolean[] = new Array(10).fill(false);
  import { createEventDispatcher } from "svelte";
  const dispatch = createEventDispatcher<{
    change: { index: number; value: number };
    mute: { index: number; muted: boolean };
  }>();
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

<!--
  10-band equaliser rack.

  On wide windows the bars would stretch into awkwardly long strips, so
  we clamp the rack to a comfortable max size and centre it. The inner
  `.rack-inner` is the element that actually grows with content — the
  outer `.rack-wrap` keeps it constrained regardless of viewport.
-->
<div class="rack-wrap">
  <div class="rack-inner">
    {#each values as v, i}
      <EqBar
        value={v}
        label={labels[i] ?? `Band ${i + 1}`}
        color={COLORS[i]}
        index={i}
        compensation={compensation[i] ?? 0}
        muted={muted[i] ?? false}
        on:change={(e) => dispatch("change", e.detail)}
        on:mute={(e) => dispatch("mute", e.detail)}
      />
    {/each}
  </div>
</div>

<style>
  .rack-wrap {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    padding: 12px 6px;
  }
  .rack-inner {
    display: flex;
    justify-content: center;
    align-items: stretch;
    gap: 12px;
    width: 100%;
    height: 100%;
    /* Clamp: at most 760 px wide, 420 px tall. Anything larger would
       make individual sliders look cartoonishly long. */
    max-width: 760px;
    max-height: 420px;
    min-height: 180px;
  }
</style>
