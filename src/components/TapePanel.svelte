<script lang="ts">
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";
  export let speed = 1;
  export let semitones = 0;
  /** True when the engine has random per-band playback factors active
   *  (set by Случайный микс / remix). Drives the "Reset" button —
   *  before this prop existed the user could not tell the random mix
   *  was on and could only revert by toggling pause/play. */
  export let remixActive = false;
  const dispatch = createEventDispatcher<{
    speed: number;
    transpose: number;
    remix: void;
    resetTape: void;
  }>();

  function onSpeed(e: Event) {
    dispatch("speed", parseFloat((e.target as HTMLInputElement).value));
  }
  function onTranspose(e: Event) {
    dispatch("transpose", parseInt((e.target as HTMLInputElement).value, 10));
  }
</script>

<div class="panel">
  <h3>{$t("panel.tape")}</h3>

  <label class="row">
    <span>{$t("tape.speed")} ×{speed.toFixed(2)}</span>
    <input
      type="range"
      min="0.25"
      max="2.5"
      step="0.01"
      value={speed}
      on:input={onSpeed}
    />
    <div class="ticks">
      <button on:click={() => dispatch("speed", 1)}>1×</button>
    </div>
  </label>

  <label class="row">
    <span>{$t("tape.transpose")}: {semitones > 0 ? "+" : ""}{semitones}</span>
    <input
      type="range"
      min="-12"
      max="12"
      step="1"
      value={semitones}
      on:input={onTranspose}
    />
  </label>

  <div class="remix-row">
    <button class="remix" on:click={() => dispatch("remix")}>{$t("tape.remix")}</button>
    {#if remixActive || speed !== 1 || semitones !== 0}
      <button class="reset" on:click={() => dispatch("resetTape")}>{$t("tape.reset")}</button>
    {/if}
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
  .row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .row span {
    color: var(--fg);
  }
  input[type="range"] {
    width: 100%;
    appearance: none;
    background: transparent;
  }
  input[type="range"]::-webkit-slider-runnable-track {
    height: 4px;
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--accent) 70%, transparent),
      color-mix(in oklab, var(--accent-hot) 70%, transparent)
    );
    border-radius: 999px;
  }
  input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fff;
    margin-top: -6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    cursor: pointer;
  }
  .ticks {
    display: flex;
    justify-content: flex-end;
  }
  .ticks button {
    font-size: 10px;
    background: rgba(255, 255, 255, 0.06);
    border: 0;
    color: var(--fg-dim);
    padding: 3px 8px;
    border-radius: var(--r-pill);
    cursor: pointer;
  }
  .remix-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .remix {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    border: 1px solid color-mix(in oklab, var(--accent) 60%, transparent);
    padding: 8px 14px;
    border-radius: var(--r-pill);
    color: var(--fg);
    cursor: pointer;
    font-size: 12px;
  }
  .remix:hover {
    background: color-mix(in oklab, var(--accent) 55%, transparent);
  }
  .reset {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.18);
    padding: 8px 14px;
    border-radius: var(--r-pill);
    color: var(--fg);
    cursor: pointer;
    font-size: 12px;
  }
  .reset:hover {
    background: rgba(255, 255, 255, 0.12);
  }
</style>
