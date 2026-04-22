<script lang="ts">
  /**
   * Frameless window chrome — pure "quiet glass".
   *
   * Affordances:
   *  – A single, subtle monochrome pill sits dead-centre of the titlebar
   *    (absolutely positioned so the right-hand min/close cluster can't
   *    push it off-axis). Click-and-drag on the bar moves the window;
   *    double-click toggles maximise. The pill is a purely informational
   *    grab-affordance — no rainbow dots, no glow, no accent colour.
   *
   *  – Right-hand minimise + close (no "myNoise Player" wordmark — if the
   *    user has the app open, we don't need to tell them).
   */
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { isTauri } from "$lib/tauri";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";
  import { t } from "$lib/i18n";

  /** Highlights the gear when its Sheet is open. */
  export let settingsActive = false;

  const dispatch = createEventDispatcher<{ settings: void }>();

  async function win(action: "minimize" | "toggleMaximize" | "close") {
    if (!isTauri()) return;
    const w = getCurrentWindow();
    if (action === "minimize") await w.minimize();
    else if (action === "toggleMaximize") await w.toggleMaximize();
    else if (action === "close") await w.close();
  }

  async function startDrag(e: MouseEvent) {
    if (!isTauri()) return;
    if ((e.target as HTMLElement).closest("button")) return;
    try {
      const w = getCurrentWindow();
      await w.startDragging();
    } catch {
      /* ignore */
    }
  }

  function onDblClick(e: MouseEvent) {
    if ((e.target as HTMLElement).closest("button")) return;
    win("toggleMaximize");
  }
</script>

<div class="titlebar" on:mousedown={startDrag} on:dblclick={onDblClick}>
  <!--  Absolutely-centred grip so the right cluster never pushes it. -->
  <div
    class="grip"
    aria-label="Перетащить окно, двойной клик — развернуть"
    role="toolbar"
  >
    <span class="pill"></span>
  </div>

  <div class="right">
    <button
      class="tbtn gear glass-adapt-ghost"
      class:active={settingsActive}
      on:click={() => dispatch("settings")}
      aria-label={$t("nav.settings")}
      title={$t("nav.settings")}
    >
      <Icon name="settings" size={14} />
    </button>
    <button class="tbtn glass-adapt-ghost" on:click={() => win("minimize")} aria-label="Свернуть">
      <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M1 5h8" />
      </svg>
    </button>
    <button class="tbtn close glass-adapt-ghost" on:click={() => win("close")} aria-label="Закрыть">
      <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M1 1l8 8 M9 1l-8 8" />
      </svg>
    </button>
  </div>
</div>

<style>
  .titlebar {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    height: var(--titlebar-h);
    padding: 0 6px;
    -webkit-app-region: drag;
    user-select: none;
    color: var(--fg-dim);
    z-index: 2;
  }

  /* True centre, independent of right cluster width. */
  .grip {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none; /* only the titlebar itself owns drag */
  }
  /* Drag-affordance pill, adaptive via mix-blend-difference so it stays
     visible over bright or dark scenes alike. */
  .pill {
    width: 44px;
    height: 4px;
    border-radius: 999px;
    background: #fff;
    mix-blend-mode: difference;
    opacity: 0.85;
    transition:
      width 0.45s var(--spring),
      opacity 0.3s ease;
  }
  .titlebar:hover .pill {
    width: 54px;
    opacity: 1;
  }

  .right {
    position: relative;
    display: flex;
    align-items: center;
    gap: 2px;
    -webkit-app-region: no-drag;
    z-index: 1;
  }
  /* Window control buttons — bare icons that auto-invert against the
     backdrop via .glass-adapt-ghost. No hover fill, no accent glow. */
  .tbtn {
    appearance: none;
    border: 0;
    background: transparent;
    width: 28px;
    height: 22px;
    border-radius: 7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.78;
    transition: opacity 0.2s ease, transform 0.25s var(--spring);
  }
  .tbtn:hover {
    opacity: 1;
    transform: scale(1.08);
  }
  .tbtn.gear {
    width: 26px;
    height: 24px;
    margin-right: 6px;
  }
  .tbtn.gear.active {
    opacity: 1;
  }
  .tbtn.gear.active::after {
    content: "";
    position: absolute;
    bottom: 2px;
    width: 10px;
    height: 2px;
    border-radius: 2px;
    background: #fff;
  }
  .tbtn.close:hover {
    /* Close flashes the destructive-red hint; difference inverts it
       back to a warm shade on pure-white backdrops, still reads. */
    color: #ff5c5c;
  }
</style>
