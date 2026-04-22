<script lang="ts">
  /**
   * Frameless window chrome.
   *
   * Two affordances:
   *
   *  • A horizontal grip of luminous dots, centred, occupying most of the
   *    bar. Click-and-drag moves the window (Tauri `startDragging`);
   *    double-click toggles maximise. No text — the app title earns no
   *    pixels per Apple's "remove if the UI reads fine without it".
   *
   *  • Right-hand minimise + close. Maximize is mapped to the double-click
   *    on the grip (exposed via aria-label of the grip). We keep just two
   *    visible buttons to reduce chrome noise.
   */
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { isTauri } from "$lib/tauri";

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

  function onGripDblClick(e: MouseEvent) {
    if ((e.target as HTMLElement).closest("button")) return;
    win("toggleMaximize");
  }
</script>

<div class="titlebar" on:mousedown={startDrag} on:dblclick={onGripDblClick}>
  <div class="grip-area" aria-label="Перетащить окно, двойной клик — развернуть">
    <span class="dots" aria-hidden="true">
      <i></i><i></i><i></i><i></i><i></i>
    </span>
  </div>
  <div class="right">
    <button class="tbtn" on:click={() => win("minimize")} aria-label="Свернуть">
      <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M1 5h8" />
      </svg>
    </button>
    <button class="tbtn danger" on:click={() => win("close")} aria-label="Закрыть">
      <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
        <path d="M1 1l8 8 M9 1l-8 8" />
      </svg>
    </button>
  </div>
</div>

<style>
  .titlebar {
    display: flex;
    align-items: center;
    height: var(--titlebar-h);
    padding: 0 6px 0 12px;
    -webkit-app-region: drag;
    user-select: none;
    color: var(--fg-dim);
    position: relative;
    z-index: 2;
  }
  .grip-area {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    cursor: default;
  }
  .dots {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(255, 255, 255, calc(var(--glass-alpha) * 2));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.18),
      0 2px 6px rgba(0, 0, 0, 0.25);
    transition: transform 0.4s var(--spring), box-shadow 0.35s ease;
  }
  .dots i {
    width: 4.5px;
    height: 4.5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.85);
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.35);
    transition: transform 0.45s var(--spring);
  }
  .dots i:nth-child(1) { background: color-mix(in oklab, var(--accent-green) 90%, white); }
  .dots i:nth-child(5) { background: color-mix(in oklab, var(--accent-green) 70%, white); }
  .grip-area:hover .dots {
    transform: scale(1.04);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.25),
      0 6px 20px color-mix(in oklab, var(--accent-green) 30%, transparent);
  }
  .grip-area:hover .dots i:nth-child(2) { transform: translateY(-1px); }
  .grip-area:hover .dots i:nth-child(4) { transform: translateY(-1px); }

  .right {
    display: flex;
    align-items: center;
    gap: 2px;
    -webkit-app-region: no-drag;
  }
  .tbtn {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--fg-dim);
    width: 28px;
    height: 22px;
    border-radius: 7px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease, transform 0.25s var(--spring);
  }
  .tbtn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: var(--fg);
    transform: scale(1.05);
  }
  .tbtn.danger:hover {
    background: color-mix(in oklab, #f05050 85%, black);
    color: #fff;
  }
</style>
