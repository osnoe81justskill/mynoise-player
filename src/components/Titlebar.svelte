<script lang="ts">
  import Icon from "./glass/Icon.svelte";
  import { invoke } from "@tauri-apps/api/core";
  import { getCurrentWindow } from "@tauri-apps/api/window";
  import { isTauri } from "$lib/tauri";
  export let title = "";
  export let logo: string | null = null;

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
</script>

<div class="titlebar" on:mousedown={startDrag}>
  <div class="left">
    {#if logo}
      <img src={logo} alt="logo" class="logo" />
    {:else}
      <div class="logo dots" aria-hidden="true"></div>
    {/if}
    <span class="title">{title}</span>
  </div>
  <div class="right">
    <button class="tbtn" on:click={() => win("minimize")} aria-label="Minimize">
      <Icon name="minimize" size={14} />
    </button>
    <button class="tbtn" on:click={() => win("toggleMaximize")} aria-label="Maximize">
      <Icon name="maximize" size={14} />
    </button>
    <button class="tbtn danger" on:click={() => win("close")} aria-label="Close">
      <Icon name="close" size={14} />
    </button>
  </div>
</div>

<style>
  .titlebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: var(--titlebar-h);
    padding: 0 8px 0 14px;
    -webkit-app-region: drag;
    user-select: none;
    color: var(--fg-dim);
    font-size: 12px;
    letter-spacing: 0.02em;
  }
  .left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .right {
    display: flex;
    align-items: center;
    gap: 4px;
    -webkit-app-region: no-drag;
  }
  .logo {
    width: 20px;
    height: 20px;
    border-radius: 6px;
    object-fit: cover;
  }
  .logo.dots {
    background: conic-gradient(
      from 180deg at 50% 50%,
      var(--accent),
      var(--accent-hot),
      var(--accent)
    );
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.2),
      0 6px 18px color-mix(in oklab, var(--accent) 45%, transparent);
  }
  .title {
    font-weight: 500;
    color: var(--fg);
    opacity: 0.75;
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
    transition: background 0.2s ease, color 0.2s ease;
  }
  .tbtn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: var(--fg);
  }
  .tbtn.danger:hover {
    background: #e84545;
    color: #fff;
  }
</style>
