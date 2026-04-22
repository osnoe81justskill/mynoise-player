<script lang="ts">
  import GlassButton from "./glass/GlassButton.svelte";
  import Icon from "./glass/Icon.svelte";
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";

  export let playing = false;
  export let loading = false;
  export let animation = false;
  export let timerActive = false;
  export let bellActive = false;
  export let activePanel: string | null = null;

  const dispatch = createEventDispatcher<{
    action: "play" | "reset" | "volUp" | "volDown" | "animation" | "timer" | "bell" | "mini";
    panel: string;
  }>();

  type IconName = "library" | "stereo" | "tape" | "sliders" | "save" | "eq";
  interface PanelDef {
    id: string;
    icon: IconName;
    labelKey: string;
  }
  const PANELS: PanelDef[] = [
    { id: "presets", icon: "library", labelKey: "panel.presets" },
    { id: "stereo", icon: "stereo", labelKey: "panel.stereo" },
    { id: "tape", icon: "tape", labelKey: "panel.tape" },
    { id: "animation", icon: "sliders", labelKey: "panel.animation" },
    { id: "save", icon: "save", labelKey: "panel.save" },
    { id: "ieq", icon: "eq", labelKey: "panel.ieq" },
  ];
</script>

<div class="bar">
  <div class="group">
    <GlassButton
      size="sm"
      title={$t("controls.reset")}
      on:click={() => dispatch("action", "reset")}
    >
      <Icon name="reset" size={16} />
    </GlassButton>
    <GlassButton
      size="sm"
      title={$t("controls.volumeDown")}
      on:click={() => dispatch("action", "volDown")}
    >
      <Icon name="volume-down" size={16} />
    </GlassButton>
    <GlassButton
      size="sm"
      title={$t("controls.volumeUp")}
      on:click={() => dispatch("action", "volUp")}
    >
      <Icon name="volume-up" size={16} />
    </GlassButton>
  </div>

  <GlassButton
    size="xl"
    title={playing ? $t("controls.pause") : $t("controls.play")}
    on:click={() => dispatch("action", "play")}
    active={loading}
  >
    {#if loading}
      <div class="spin" aria-hidden="true"></div>
    {:else if playing}
      <Icon name="pause" size={34} />
    {:else}
      <Icon name="play" size={34} />
    {/if}
  </GlassButton>

  <div class="group">
    <GlassButton
      size="sm"
      title={$t("controls.animation")}
      active={animation}
      on:click={() => dispatch("action", "animation")}
    >
      <Icon name="sliders" size={16} />
    </GlassButton>
    <GlassButton
      size="sm"
      title={$t("controls.bell")}
      active={bellActive}
      on:click={() => dispatch("action", "bell")}
    >
      <Icon name="bell" size={16} />
    </GlassButton>
    <GlassButton
      size="sm"
      title={$t("controls.timer")}
      active={timerActive}
      on:click={() => dispatch("action", "timer")}
    >
      <Icon name="timer" size={16} />
    </GlassButton>
  </div>
</div>

<div class="panels">
  {#each PANELS as p}
    <button
      class="tab"
      class:active={activePanel === p.id}
      on:click={() => dispatch("panel", p.id)}
      title={$t(p.labelKey)}
    >
      <Icon name={p.icon} size={14} />
      <span>{$t(p.labelKey)}</span>
    </button>
  {/each}
</div>

<style>
  .bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 24px;
  }
  .group {
    display: flex;
    gap: 10px;
  }
  .spin {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-top-color: #fff;
    animation: spin 0.9s linear infinite;
  }
  .panels {
    display: flex;
    justify-content: center;
    gap: 6px;
    margin-top: 14px;
    flex-wrap: wrap;
  }
  .tab {
    appearance: none;
    border: 0;
    background: rgba(255, 255, 255, 0.04);
    color: var(--fg-dim);
    font-size: 12px;
    padding: 6px 12px;
    border-radius: var(--r-pill);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition:
      background 0.22s ease,
      color 0.22s ease,
      transform 0.22s var(--spring-soft);
  }
  .tab:hover {
    color: var(--fg);
    background: rgba(255, 255, 255, 0.08);
    transform: translateY(-1px);
  }
  .tab.active {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    color: #fff;
    box-shadow: 0 8px 20px color-mix(in oklab, var(--accent) 32%, transparent);
  }
</style>
