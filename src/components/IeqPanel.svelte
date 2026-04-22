<script lang="ts">
  import { ieqCurve, ieqMode, type IeqMode } from "$lib/store/generator";
  import { t } from "$lib/i18n";
  import EqBar from "./EqBar.svelte";

  const MODES: IeqMode[] = ["off", "balanced", "full"];
  const MODE_LABELS: Record<IeqMode, string> = {
    off: "ieq.off",
    balanced: "ieq.balanced",
    full: "ieq.full",
  };

  let localCurve = [...$ieqCurve];
  $: if (localCurve.length !== 10) localCurve = new Array(10).fill(0);

  function set(i: number, v: number) {
    const next = [...localCurve];
    next[i] = v;
    localCurve = next;
  }

  function save() {
    ieqCurve.set([...localCurve]);
  }
</script>

<div class="panel">
  <h3>{$t("ieq.title")}</h3>
  <p class="explain">{$t("ieq.explain")}</p>

  <div class="rack">
    {#each localCurve as v, i}
      <EqBar
        value={v}
        label={`${i + 1}`}
        color="var(--band-{i})"
        index={i}
        on:change={(e) => set(e.detail.index, e.detail.value)}
      />
    {/each}
  </div>

  <div class="actions">
    <div class="seg">
      {#each MODES as m}
        <button
          class="seg-btn"
          class:active={$ieqMode === m}
          on:click={() => ieqMode.set(m)}
        >
          {$t(MODE_LABELS[m])}
        </button>
      {/each}
    </div>
    <button class="save" on:click={save}>{$t("ieq.save")}</button>
  </div>
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  h3 {
    margin: 0;
    font-size: 14px;
    text-transform: uppercase;
    opacity: 0.85;
  }
  .explain {
    margin: 0;
    font-size: 12px;
    color: var(--fg-dim);
    line-height: 1.5;
  }
  .rack {
    display: flex;
    justify-content: center;
    gap: 6px;
    height: 160px;
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .seg {
    display: flex;
    gap: 4px;
    background: rgba(255, 255, 255, 0.04);
    border-radius: var(--r-pill);
    padding: 4px;
  }
  .seg-btn {
    flex: 1;
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--fg-dim);
    font-size: 11px;
    padding: 6px;
    border-radius: var(--r-pill);
    cursor: pointer;
  }
  .seg-btn.active {
    background: color-mix(in oklab, var(--accent) 45%, transparent);
    color: #fff;
  }
  .save {
    appearance: none;
    border: 1px solid color-mix(in oklab, var(--accent) 55%, transparent);
    background: color-mix(in oklab, var(--accent) 35%, transparent);
    color: #fff;
    padding: 8px 14px;
    border-radius: var(--r-pill);
    font-size: 12px;
    cursor: pointer;
  }
</style>
