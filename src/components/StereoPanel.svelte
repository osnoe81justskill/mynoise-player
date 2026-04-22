<script lang="ts">
  import type { StereoWidth } from "$lib/audio/engine";
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";
  export let value: StereoWidth = "normal";
  const dispatch = createEventDispatcher<{ change: StereoWidth }>();
  const OPTIONS: StereoWidth[] = ["mono", "narrow", "normal", "wide"];
  const LABELS: Record<StereoWidth, string> = {
    mono: "stereo.mono",
    narrow: "stereo.narrow",
    normal: "stereo.normal",
    wide: "stereo.wide",
  };
</script>

<div class="panel">
  <h3>{$t("panel.stereo")}</h3>
  <div class="seg">
    {#each OPTIONS as opt}
      <button
        class="seg-btn"
        class:active={value === opt}
        on:click={() => dispatch("change", opt)}
      >
        {$t(LABELS[opt])}
      </button>
    {/each}
  </div>
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h3 {
    font-size: 14px;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.02em;
    opacity: 0.85;
  }
  .seg {
    display: flex;
    border-radius: var(--r-pill);
    background: rgba(255, 255, 255, 0.04);
    padding: 4px;
    gap: 2px;
  }
  .seg-btn {
    flex: 1;
    appearance: none;
    border: 0;
    padding: 8px 10px;
    background: transparent;
    color: var(--fg-dim);
    border-radius: var(--r-pill);
    font-size: 12px;
    cursor: pointer;
    transition:
      background 0.25s ease,
      color 0.25s ease,
      transform 0.25s var(--spring-soft);
  }
  .seg-btn:hover {
    color: var(--fg);
  }
  .seg-btn.active {
    background: color-mix(in oklab, var(--accent) 45%, transparent);
    color: #fff;
    box-shadow: 0 6px 16px color-mix(in oklab, var(--accent) 28%, transparent);
  }
</style>
