<script lang="ts">
  import { onMount } from "svelte";
  import Titlebar from "./components/Titlebar.svelte";
  import BgLayer from "./components/BgLayer.svelte";
  import Library from "./components/Library.svelte";
  import Player from "./components/Player.svelte";
  import SettingsView from "./components/SettingsView.svelte";
  import Icon from "./components/glass/Icon.svelte";
  import { currentGenerator } from "$lib/store/generator";
  import { settings, applySettingsToRoot } from "$lib/store/settings";
  import { lang, setLang, t } from "$lib/i18n";

  type View = "library" | "player" | "settings";

  let view: View = "library";
  let selectedUrl: string | null = null;

  function openGenerator(url: string) {
    selectedUrl = url;
    view = "player";
  }

  onMount(() => {
    applySettingsToRoot($settings);
    if ($settings.language !== "auto") setLang($settings.language);
    if ($settings.lastGeneratorUrl) {
      openGenerator($settings.lastGeneratorUrl);
    }
  });

  $: applySettingsToRoot($settings);
  $: {
    if ($settings.language !== "auto") setLang($settings.language);
  }

  $: bgSrc = $currentGenerator?.bgImage ?? "";
</script>

<BgLayer src={bgSrc} custom={$settings.customBackground} blur={view === "library" ? 14 : 0} />

<Titlebar title="myNoise Player" logo={$settings.customLogo} />

<main class="main">
  <nav class="nav glass">
    <button
      class:active={view === "library"}
      on:click={() => (view = "library")}
      aria-label={$t("nav.library")}
      title={$t("nav.library")}
    >
      <Icon name="library" size={18} />
    </button>
    <button
      class:active={view === "player"}
      on:click={() => selectedUrl && (view = "player")}
      disabled={!selectedUrl}
      aria-label={$t("nav.player")}
      title={$t("nav.player")}
    >
      <Icon name="play" size={18} />
    </button>
    <div class="spacer"></div>
    <button
      class:active={view === "settings"}
      on:click={() => (view = "settings")}
      aria-label={$t("nav.settings")}
      title={$t("nav.settings")}
    >
      <Icon name="settings" size={18} />
    </button>
  </nav>

  <div class="stage">
    {#if view === "library"}
      <Library on:open={(e) => openGenerator(e.detail)} />
    {:else if view === "player" && selectedUrl}
      {#key selectedUrl}
        <Player
          generatorUrl={selectedUrl}
          on:back={() => (view = "library")}
          on:open={(e) => openGenerator(e.detail)}
        />
      {/key}
    {:else if view === "settings"}
      <SettingsView />
    {/if}
  </div>
</main>

<style>
  .main {
    display: flex;
    width: 100%;
    height: calc(100% - var(--titlebar-h));
    position: relative;
  }
  .nav {
    position: relative;
    margin: 12px 0 12px 12px;
    padding: 14px 8px;
    width: 58px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    z-index: 2;
  }
  .nav button {
    appearance: none;
    border: 0;
    background: transparent;
    width: 42px;
    height: 42px;
    border-radius: 999px;
    color: var(--fg-dim);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease, transform 0.3s var(--spring-soft);
  }
  .nav button:hover:not(:disabled) {
    color: var(--fg);
    background: rgba(255, 255, 255, 0.08);
    transform: translateY(-1px);
  }
  .nav button.active {
    color: #fff;
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    box-shadow: 0 8px 20px color-mix(in oklab, var(--accent) 28%, transparent);
  }
  .nav button:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .spacer {
    flex: 1;
  }
  .stage {
    flex: 1;
    position: relative;
    overflow: hidden;
  }
</style>
