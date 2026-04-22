<script lang="ts">
  /**
   * App shell.
   *
   * Layout:
   *   ┌─────────────── Titlebar (frameless grip dots) ───────────────┐
   *   │ rail │                  primary stage                        │
   *   │      │  (Player if a generator is selected, else Library)    │
   *   └──────┴──────────────────────────────────────────────────────┘
   *        + transient Sheet overlays (Library / Settings) that slide
   *          in from their origin side and can be flung back.
   *
   * The Player is mounted once the first generator is opened and is never
   * unmounted afterwards — playback continues uninterrupted while the user
   * explores Library or tweaks Settings.
   */
  import { onMount } from "svelte";
  import Titlebar from "./components/Titlebar.svelte";
  import BgLayer from "./components/BgLayer.svelte";
  import Library from "./components/Library.svelte";
  import Player from "./components/Player.svelte";
  import SettingsView from "./components/SettingsView.svelte";
  import Sheet from "./components/Sheet.svelte";
  import Icon from "./components/glass/Icon.svelte";
  import { currentGenerator } from "$lib/store/generator";
  import { settings, applySettingsToRoot } from "$lib/store/settings";
  import { setLang, t } from "$lib/i18n";
  import {
    setCachePolicy,
    setFavouriteUrls,
  } from "$lib/audio/bufferCache";
  import { favourites } from "$lib/store/generator";
  import { isTauri } from "$lib/tauri";
  import { invoke } from "@tauri-apps/api/core";

  type Overlay = "library" | "settings" | null;

  let selectedUrl: string | null = null;
  let overlay: Overlay = null;

  function openGenerator(url: string) {
    selectedUrl = url;
    overlay = null;
  }

  onMount(async () => {
    applySettingsToRoot($settings);
    if ($settings.language !== "auto") setLang($settings.language);
    setCachePolicy($settings.cache);
    // Re-register any permanent-cache path the user picked in a prior
    // session so Rust side accepts read/write calls for it.
    if (isTauri() && $settings.cache.mode === "permanent") {
      try {
        await invoke("register_cache_dir", { path: $settings.cache.path });
      } catch (e) {
        console.warn("re-register cache dir failed", e);
      }
    }
    if ($settings.lastGeneratorUrl) {
      openGenerator($settings.lastGeneratorUrl);
    }
  });

  $: applySettingsToRoot($settings);
  $: setCachePolicy($settings.cache);
  $: setFavouriteUrls($favourites);
  $: {
    if ($settings.language !== "auto") setLang($settings.language);
  }

  /** The stage is Player whenever the user has picked a generator —
   *  Library becomes an overlay (no more "navigation kills the music"). */
  $: showPlayer = selectedUrl !== null;

  // Background priority:
  //  • If `pinBackground` is on and the user has a custom picture,
  //    that picture takes over everywhere.
  //  • On the Library stage we always show the custom picture if any
  //    (no generator is active yet).
  //  • Otherwise show the generator's own bgImage.
  $: useCustom = !!$settings.customBackground && ($settings.pinBackground || !showPlayer);
  $: bgCustom = useCustom ? $settings.customBackground : null;
  $: bgSrc = useCustom ? "" : $currentGenerator?.bgImage ?? "";
</script>

<BgLayer
  src={bgSrc}
  custom={bgCustom}
  blur={showPlayer ? 0 : 14}
  bleed={showPlayer ? "player" : "library"}
/>

<Titlebar />

<main class="main">
  <nav class="rail" aria-label={$t("nav.library")}>
    <button
      class="rbtn"
      class:active={overlay === "library"}
      on:click={() => (overlay = overlay === "library" ? null : "library")}
      aria-label={$t("nav.library")}
      title={$t("nav.library")}
    >
      <Icon name="library" size={18} />
    </button>

    <div class="spacer"></div>

    <button
      class="rbtn"
      class:active={overlay === "settings"}
      on:click={() => (overlay = overlay === "settings" ? null : "settings")}
      aria-label={$t("nav.settings")}
      title={$t("nav.settings")}
    >
      <Icon name="settings" size={18} />
    </button>
  </nav>

  <div class="stage">
    {#if showPlayer && selectedUrl}
      <Player
        generatorUrl={selectedUrl}
        on:back={() => (overlay = "library")}
        on:open={(e) => openGenerator(e.detail)}
      />
    {:else}
      <div class="welcome">
        <Library on:open={(e) => openGenerator(e.detail)} embedded={false} />
      </div>
    {/if}
  </div>
</main>

<!-- Library overlay (only visible when Player is the base stage). -->
{#if showPlayer}
  <Sheet open={overlay === "library"} side="left" size={420} on:close={() => (overlay = null)}>
    <Library on:open={(e) => openGenerator(e.detail)} embedded={true} />
  </Sheet>
{/if}

<!-- Settings overlay (always available). -->
<Sheet open={overlay === "settings"} side="right" size={380} on:close={() => (overlay = null)}>
  <SettingsView />
</Sheet>

<style>
  .main {
    display: flex;
    width: 100%;
    height: calc(100% - var(--titlebar-h));
    position: relative;
  }
  .rail {
    position: relative;
    width: var(--rail-w);
    padding: 10px 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    z-index: 2;
  }
  .rbtn {
    appearance: none;
    border: 0;
    background: transparent;
    width: 36px;
    height: 36px;
    border-radius: 999px;
    color: var(--fg-faint);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
      background 0.22s ease,
      color 0.22s ease,
      transform 0.35s var(--spring-soft);
  }
  .rbtn:hover {
    color: var(--fg);
    background: rgba(255, 255, 255, 0.06);
    transform: scale(1.05);
  }
  .rbtn.active {
    color: var(--accent-green);
    background: rgba(255, 255, 255, 0.08);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.1),
      0 4px 14px color-mix(in oklab, var(--accent-green) 18%, transparent);
  }
  .rbtn.active::after {
    content: "";
    position: absolute;
    right: -4px;
    width: 3px;
    height: 18px;
    border-radius: 3px;
    background: var(--accent-green);
    box-shadow: 0 0 8px color-mix(in oklab, var(--accent-green) 50%, transparent);
  }
  .spacer {
    flex: 1;
  }

  .stage {
    flex: 1;
    position: relative;
    overflow: hidden;
  }
  .welcome {
    width: 100%;
    height: 100%;
  }
</style>
