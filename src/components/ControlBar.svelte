<script lang="ts">
  /**
   * Transport controls for the player.
   *
   *   [reset]  [volume▼]  [ ▶/⏸ xl ]  [anim]  [bell]  [timer]
   *   └──── panel tabs ────────────────────────────────────┘
   *
   * Volume is a single speaker-icon button; clicking it reveals a small
   * horizontal slider popover so we don't burn three separate buttons
   * on up/down/level. Clicking the icon a second time (or anywhere
   * outside the popover) hides it. Scroll-wheel on the icon nudges the
   * level in 5% steps without opening the popover.
   */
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
  export let volume = 0.8;

  const dispatch = createEventDispatcher<{
    action: "play" | "reset" | "animation" | "timer" | "bell" | "slidersUp" | "slidersDown";
    panel: string;
    volume: number;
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

  let volOpen = false;
  let volRef: HTMLDivElement | null = null;

  function iconForVol(v: number): "volume-down" | "volume-up" | "volume-mute" {
    if (v <= 0.01) return "volume-mute";
    if (v < 0.5) return "volume-down";
    return "volume-up";
  }

  function onVolInput(e: Event) {
    const v = parseFloat((e.target as HTMLInputElement).value);
    dispatch("volume", v);
  }
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.05 : -0.05;
    dispatch("volume", Math.max(0, Math.min(1, volume + step)));
  }

  /** Keep a handler reference so we can remove it again when the
   *  popover closes for any reason. Using `{ once: true }` didn't work
   *  because an inside-click fired the listener without closing the
   *  popover, leaving no listener for the eventual outside-click. */
  let volOutsideHandler: ((e: MouseEvent) => void) | null = null;
  $: {
    if (volOpen && !volOutsideHandler) {
      volOutsideHandler = (e: MouseEvent) => {
        if (!volRef || !volRef.contains(e.target as Node)) volOpen = false;
      };
      window.addEventListener("mousedown", volOutsideHandler);
    } else if (!volOpen && volOutsideHandler) {
      window.removeEventListener("mousedown", volOutsideHandler);
      volOutsideHandler = null;
    }
  }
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

    <div class="vol-wrap" bind:this={volRef}>
      <GlassButton
        size="sm"
        title={`${$t("controls.volume")}: ${Math.round(volume * 100)}%`}
        active={volOpen}
        on:click={() => (volOpen = !volOpen)}
        on:wheel={onWheel}
      >
        <Icon name={iconForVol(volume)} size={16} />
      </GlassButton>
      {#if volOpen}
        <div class="popover glass" role="dialog">
          <input
            class="vol-slider"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            on:input={onVolInput}
          />
          <div class="vol-label">{Math.round(volume * 100)}%</div>
        </div>
      {/if}
    </div>

    <!-- Increase / decrease ALL band sliders gradually. Same UX as the
         original mynoise.net K/J shortcuts: a single click pulls every
         level up or down by 5% over ~700 ms (ease-out tween in the
         Player), so the soundscape morphs smoothly rather than
         clipping to 0 or 1. The buttons stack vertically to take the
         visual footprint of one large slot in the bar. -->
    <div class="levels-stack">
      <GlassButton
        size="xs"
        title={$t("controls.slidersUp")}
        on:click={() => dispatch("action", "slidersUp")}
      >
        <Icon name="chevron-up" size={12} />
      </GlassButton>
      <GlassButton
        size="xs"
        title={$t("controls.slidersDown")}
        on:click={() => dispatch("action", "slidersDown")}
      >
        <Icon name="chevron-down" size={12} />
      </GlassButton>
    </div>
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
      class="tab glass-adapt"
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
  .levels-stack {
    display: inline-flex;
    flex-direction: column;
    gap: 2px;
    align-items: center;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20px;
  }
  .group {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .vol-wrap {
    position: relative;
  }
  .popover {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 14px;
    border-radius: var(--r-lg);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 180px;
    z-index: 20;
    animation: fade-in-up 0.24s var(--spring) both;
  }
  .vol-slider {
    width: 100%;
    appearance: none;
    background: transparent;
    height: 18px;
  }
  .vol-slider::-webkit-slider-runnable-track {
    height: 4px;
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--accent-green) 70%, transparent),
      color-mix(in oklab, var(--accent-green-hot) 60%, transparent)
    );
    border-radius: 999px;
  }
  .vol-slider::-webkit-slider-thumb {
    appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #fff;
    margin-top: -5px;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.4);
    cursor: pointer;
  }
  .vol-slider::-moz-range-track {
    height: 4px;
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--accent-green) 70%, transparent),
      color-mix(in oklab, var(--accent-green-hot) 60%, transparent)
    );
    border-radius: 999px;
  }
  .vol-slider::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #fff;
    border: 0;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.4);
    cursor: pointer;
  }
  .vol-label {
    font-size: 10px;
    color: var(--fg-dim);
    letter-spacing: 0.04em;
  }

  .spin {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-top-color: var(--accent-green);
    animation: spin 1.3s linear infinite;
  }

  .panels {
    display: flex;
    justify-content: center;
    gap: 4px;
    margin-top: 10px;
    flex-wrap: wrap;
  }
  /* Panel tabs — adaptive frost pills via .glass-adapt. Icon + label
     auto-invert against the backdrop, so the row stays readable on
     every scene without per-state colour.

     `line-height: 1` + explicit min-height keeps the text baseline
     locked to the icon's optical centre across fonts — the earlier
     default line-height caused labels like "Скорость" whose cap
     height is taller than "iEQ" to float half a pixel above the
     14px icon. */
  .tab {
    appearance: none;
    font-size: 11px;
    line-height: 1;
    min-height: 24px;
    padding: 5px 11px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    opacity: 0.78;
    transition:
      opacity 0.2s ease,
      transform 0.22s var(--spring-soft);
  }
  .tab > :global(svg) {
    display: block;
    flex-shrink: 0;
  }
  .tab > span {
    display: inline-flex;
    align-items: center;
  }
  .tab:hover {
    opacity: 1;
    transform: translateY(-1px);
  }
  .tab.active {
    opacity: 1;
  }
  .tab.active::after {
    content: "";
    width: 4px;
    height: 4px;
    border-radius: 999px;
    background: #fff;
  }
</style>
