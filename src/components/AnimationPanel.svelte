<script lang="ts">
  import type { AnimMode } from "$lib/audio/animator";
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";

  export let enabled = false;
  export let mode: AnimMode = "soft";
  export let speed = 1;

  const MODES: AnimMode[] = ["soft", "hard", "solo", "duo", "trio", "quad"];
  const SPEED_MIN = 0.1;
  const SPEED_MAX = 20;

  const dispatch = createEventDispatcher<{
    enable: boolean;
    mode: AnimMode;
    speed: number;
  }>();

  function onEnable(e: Event) {
    dispatch("enable", (e.target as HTMLInputElement).checked);
  }
  function clampSpeed(v: number): number {
    if (Number.isNaN(v)) return speed;
    return Math.min(SPEED_MAX, Math.max(SPEED_MIN, v));
  }
  function onSpeedRange(e: Event) {
    dispatch("speed", clampSpeed(parseFloat((e.target as HTMLInputElement).value)));
  }
  function onSpeedNumber(e: Event) {
    const raw = parseFloat((e.target as HTMLInputElement).value);
    dispatch("speed", clampSpeed(raw));
  }
</script>

<div class="panel">
  <h3>{$t("panel.animation")}</h3>

  <label class="toggle">
    <span>{enabled ? $t("animation.on") : $t("animation.off")}</span>
    <input
      type="checkbox"
      checked={enabled}
      on:change={onEnable}
    />
    <span class="switch"><span class="knob"></span></span>
  </label>

  <div class="modes">
    {#each MODES as m}
      <button
        class="mode"
        class:active={mode === m}
        on:click={() => dispatch("mode", m)}
      >
        {m}
      </button>
    {/each}
  </div>

  <div class="row">
    <div class="row-head">
      <span>{$t("animation.speed")}</span>
      <!-- Numeric field for precise control when the slider feels
           too coarse (0.1 step, clamped to 0.1 .. 20). -->
      <input
        class="speed-num"
        type="number"
        min={SPEED_MIN}
        max={SPEED_MAX}
        step="0.1"
        value={speed}
        on:change={onSpeedNumber}
      />
    </div>
    <input
      class="speed-range"
      type="range"
      min={SPEED_MIN}
      max={SPEED_MAX}
      step="0.1"
      value={speed}
      on:input={onSpeedRange}
    />
    <div class="range-ticks">
      <span>×0.1</span><span>×1</span><span>×5</span><span>×10</span><span>×20</span>
    </div>
  </div>
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  h3 {
    font-size: 14px;
    margin: 0;
    text-transform: uppercase;
    opacity: 0.85;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    position: relative;
    font-size: 12px;
    color: var(--fg);
  }
  .toggle input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }
  .switch {
    margin-left: auto;
    width: 38px;
    height: 22px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.12);
    position: relative;
    transition: background 0.3s var(--spring-soft);
  }
  .knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.35s var(--spring);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
  .toggle input:checked ~ .switch {
    background: color-mix(in oklab, var(--accent) 70%, transparent);
  }
  .toggle input:checked ~ .switch .knob {
    transform: translateX(16px);
  }
  .modes {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .mode {
    appearance: none;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: var(--fg-dim);
    border-radius: var(--r-pill);
    font-size: 11px;
    padding: 5px 12px;
    cursor: pointer;
    text-transform: capitalize;
  }
  .mode.active {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    color: #fff;
    border-color: transparent;
  }
  .row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
  }
  .row-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .row-head span {
    flex: 1;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 10.5px;
    color: var(--fg-dim);
  }
  .speed-num {
    width: 74px;
    padding: 4px 8px;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: var(--fg);
    background: rgba(0, 0, 0, 0.3);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: var(--r-xs);
    outline: none;
  }
  .speed-num:focus-visible {
    border-color: rgba(255, 255, 255, 0.28);
  }
  .range-ticks {
    display: flex;
    justify-content: space-between;
    font-size: 9.5px;
    letter-spacing: 0.05em;
    color: var(--fg-faint);
    font-variant-numeric: tabular-nums;
  }
  input[type="range"] {
    width: 100%;
  }
</style>
