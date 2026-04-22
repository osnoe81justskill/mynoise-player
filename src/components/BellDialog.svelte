<script lang="ts">
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";
  export let open = false;
  let mode: "random" | "pomodoro" = "random";
  let minGap = 5;
  let maxGap = 15;
  let work = 25;
  let rest = 5;
  const dispatch = createEventDispatcher<{
    start: { mode: "random" | "pomodoro"; minGap: number; maxGap: number; work: number; rest: number };
    cancel: void;
  }>();
</script>

{#if open}
  <div class="backdrop fade-in-up" on:click={() => dispatch("cancel")}>
    <div class="dialog glass" on:click|stopPropagation>
      <h3>{$t("bell.title")}</h3>
      <div class="seg">
        <button class:active={mode === "random"} on:click={() => (mode = "random")}>
          {$t("bell.random")}
        </button>
        <button class:active={mode === "pomodoro"} on:click={() => (mode = "pomodoro")}>
          {$t("bell.pomodoro")}
        </button>
      </div>

      {#if mode === "random"}
        <label>{$t("bell.min")} <input type="number" bind:value={minGap} min="1" max="120" /></label>
        <label>{$t("bell.max")} <input type="number" bind:value={maxGap} min="1" max="240" /></label>
      {:else}
        <label>{$t("bell.work")} <input type="number" bind:value={work} min="1" max="120" /></label>
        <label>{$t("bell.rest")} <input type="number" bind:value={rest} min="1" max="60" /></label>
      {/if}

      <div class="actions">
        <button class="btn" on:click={() => dispatch("cancel")}>{$t("timer.cancel")}</button>
        <button
          class="btn primary"
          on:click={() => dispatch("start", { mode, minGap, maxGap, work, rest })}
        >{$t("timer.start")}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(10px);
    display: grid;
    place-items: center;
    z-index: 300;
  }
  .dialog {
    width: min(380px, 92vw);
    padding: 22px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    animation: fade-in-up 0.4s var(--spring) both;
  }
  h3 {
    margin: 0;
    font-size: 15px;
  }
  .seg {
    display: flex;
    gap: 4px;
    background: rgba(255, 255, 255, 0.04);
    border-radius: var(--r-pill);
    padding: 4px;
  }
  .seg button {
    flex: 1;
    background: transparent;
    border: 0;
    color: var(--fg-dim);
    padding: 6px 10px;
    border-radius: var(--r-pill);
    cursor: pointer;
    font-size: 12px;
  }
  .seg button.active {
    background: color-mix(in oklab, var(--accent) 45%, transparent);
    color: #fff;
  }
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: var(--fg-dim);
  }
  input {
    width: 80px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    padding: 6px 10px;
    border-radius: var(--r-sm);
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
  .btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    padding: 8px 14px;
    border-radius: var(--r-pill);
    cursor: pointer;
  }
  .btn.primary {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    border-color: color-mix(in oklab, var(--accent) 60%, transparent);
  }
</style>
