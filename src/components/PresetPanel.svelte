<script lang="ts">
  import type { Preset, GeneratorMeta } from "$lib/mynoise/parser";
  import { customPresets } from "$lib/store/generator";
  import { t } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";

  export let meta: GeneratorMeta;
  export let currentValues: number[];

  const dispatch = createEventDispatcher<{ apply: Preset }>();

  const BUILTIN: Preset[] = [
    { name: "White", values: [0.18, 0.21, 0.24, 0.27, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5] },
    { name: "Pink", values: [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3] },
    { name: "Brown", values: [0.5, 0.46, 0.42, 0.38, 0.34, 0.3, 0.27, 0.24, 0.21, 0.18] },
    { name: "Zeroed", values: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  ];

  let newName = "";
  $: mine = $customPresets[meta.shortcode] ?? [];

  function save() {
    if (!newName.trim()) return;
    const presetToSave: Preset = { name: newName.trim(), values: currentValues.slice() };
    customPresets.update((all) => {
      const arr = all[meta.shortcode] ? [...all[meta.shortcode]] : [];
      arr.push(presetToSave);
      return { ...all, [meta.shortcode]: arr };
    });
    newName = "";
  }

  function remove(idx: number) {
    customPresets.update((all) => {
      const arr = (all[meta.shortcode] ?? []).filter((_, i) => i !== idx);
      return { ...all, [meta.shortcode]: arr };
    });
  }
</script>

<div class="panel">
  <h3>{$t("panel.presets")}</h3>

  <div class="section">
    <div class="group-label">Core profiles</div>
    <div class="pills">
      {#each BUILTIN as p}
        <button class="pill" on:click={() => dispatch("apply", p)}>{p.name}</button>
      {/each}
    </div>
  </div>

  {#if meta.presets.length}
    <div class="section">
      <div class="group-label">{meta.title}</div>
      <div class="pills">
        {#each meta.presets as p}
          <button class="pill" on:click={() => dispatch("apply", p)}>{p.name}</button>
        {/each}
      </div>
    </div>
  {/if}

  <div class="section">
    <div class="group-label">{$t("save.save")}</div>
    <div class="save-row">
      <input
        type="text"
        placeholder={$t("save.name")}
        bind:value={newName}
        on:keydown={(e) => e.key === "Enter" && save()}
      />
      <button class="pill primary" on:click={save} disabled={!newName.trim()}>
        <Icon name="plus" size={14} /> {$t("save.save")}
      </button>
    </div>
    {#if mine.length}
      <div class="pills mine">
        {#each mine as p, i}
          <div class="custom-pill">
            <button class="pill" on:click={() => dispatch("apply", p)}>{p.name}</button>
            <button class="x" on:click={() => remove(i)} aria-label="remove">
              <Icon name="close" size={12} />
            </button>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 4px 2px;
  }
  h3 {
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.02em;
    margin: 0;
    color: var(--fg);
    text-transform: uppercase;
    opacity: 0.85;
  }
  .section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .group-label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--fg-faint);
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .pill {
    appearance: none;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.04);
    color: var(--fg);
    font-size: 12px;
    padding: 5px 11px;
    border-radius: var(--r-pill);
    cursor: pointer;
    transition:
      background 0.2s ease,
      transform 0.25s var(--spring-soft),
      border-color 0.2s ease;
  }
  .pill:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.3);
    transform: translateY(-1px);
  }
  .pill.primary {
    background: color-mix(in oklab, var(--accent) 45%, transparent);
    border-color: color-mix(in oklab, var(--accent) 70%, transparent);
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .save-row {
    display: flex;
    gap: 6px;
  }
  .save-row input {
    flex: 1;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: var(--r-sm);
    padding: 6px 10px;
    color: var(--fg);
    font-size: 12px;
  }
  .save-row input:focus {
    outline: none;
    border-color: var(--accent);
  }
  .custom-pill {
    position: relative;
    display: inline-flex;
  }
  .x {
    background: rgba(255, 255, 255, 0.1);
    border: 0;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    margin-left: 4px;
    color: var(--fg-dim);
    cursor: pointer;
  }
  .x:hover {
    background: #e84545;
    color: #fff;
  }
</style>
