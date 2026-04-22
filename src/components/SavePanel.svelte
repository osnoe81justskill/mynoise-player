<script lang="ts">
  import { buildShareUrl } from "$lib/shareUrl";
  import type { GeneratorMeta } from "$lib/mynoise/parser";
  import { t } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";

  export let meta: GeneratorMeta;
  export let values: number[] = [];
  export let tapeSpeed = 1;
  export let animation = { enabled: false, mode: "soft", speed: 2 };

  let loadUrl = "";
  const dispatch = createEventDispatcher<{ load: string }>();

  $: shareUrl = buildShareUrl(meta, {
    values,
    tapeSpeed,
    animation: animation.enabled
      ? { enabled: true, mode: animation.mode, speed: animation.speed }
      : undefined,
  });

  let copied = false;
  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
      setTimeout(() => (copied = false), 1600);
    } catch {
      /* ignore */
    }
  }
</script>

<div class="panel">
  <h3>{$t("panel.save")}</h3>

  <div class="row">
    <label>{$t("save.url")}</label>
    <div class="field">
      <input readonly value={shareUrl} />
      <button class="copy" on:click={copy}>
        {#if copied}
          <Icon name="check" size={14} />
        {:else}
          <Icon name="link" size={14} />
        {/if}
        {$t("save.copy")}
      </button>
    </div>
  </div>

  <div class="row">
    <label>{$t("save.load")}</label>
    <div class="field">
      <input
        placeholder="https://mynoise.net/NoiseMachines/..."
        bind:value={loadUrl}
      />
      <button
        class="copy primary"
        disabled={!loadUrl}
        on:click={() => {
          if (loadUrl) dispatch("load", loadUrl);
          loadUrl = "";
        }}
      >
        {$t("library.open")}
      </button>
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
    margin: 0;
    font-size: 14px;
    text-transform: uppercase;
    opacity: 0.85;
  }
  .row {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
  }
  label {
    color: var(--fg-dim);
  }
  .field {
    display: flex;
    gap: 6px;
  }
  input {
    flex: 1;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: var(--r-sm);
    padding: 6px 10px;
    color: var(--fg);
    font-size: 11px;
    font-family: var(--font-mono);
  }
  input:focus {
    outline: none;
    border-color: var(--accent);
  }
  .copy {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: rgba(255, 255, 255, 0.06);
    color: var(--fg);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--r-sm);
    padding: 6px 10px;
    font-size: 12px;
    cursor: pointer;
  }
  .copy:hover {
    background: rgba(255, 255, 255, 0.12);
  }
  .copy.primary {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    border-color: color-mix(in oklab, var(--accent) 60%, transparent);
  }
  .copy.primary:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
</style>
