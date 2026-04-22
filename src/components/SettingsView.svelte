<script lang="ts">
  import { settings, applySettingsToRoot, type Theme } from "$lib/store/settings";
  import { setLang, t, type Lang } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import { open as pickFile } from "@tauri-apps/plugin-dialog";
  import { isTauri } from "$lib/tauri";

  $: applySettingsToRoot($settings);

  async function pickImage(key: "customBackground" | "customLogo") {
    let path: string | null = null;
    if (isTauri()) {
      const picked = await pickFile({
        multiple: false,
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] }],
      });
      if (typeof picked === "string") {
        path = convertFileSrc(picked);
      }
    } else {
      const f = await pickFileBrowser();
      if (f) path = await readAsDataUrl(f);
    }
    if (path) settings.update((s) => ({ ...s, [key]: path }));
  }

  async function pickFileBrowser(): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => resolve(input.files?.[0] ?? null);
      input.click();
    });
  }

  function readAsDataUrl(f: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(f);
    });
  }

  /** Convert a Tauri filesystem path to a webview-safe asset URL. */
  function convertFileSrc(p: string): string {
    return `asset://localhost/${encodeURIComponent(p).replace(/%2F/g, "/")}`;
  }

  const THEMES: Theme[] = ["auto", "dark", "light"];
  const LANGS: (Lang | "auto")[] = ["auto", "en", "ru"];
</script>

<div class="view">
  <h2>{$t("settings.title")}</h2>

  <section class="glass">
    <h3>{$t("settings.theme")}</h3>
    <div class="seg">
      {#each THEMES as th}
        <button
          class:active={$settings.theme === th}
          on:click={() => settings.update((s) => ({ ...s, theme: th }))}
        >
          {$t(`settings.theme.${th}`)}
        </button>
      {/each}
    </div>

    <h3>{$t("settings.language")}</h3>
    <div class="seg">
      {#each LANGS as l}
        <button
          class:active={$settings.language === l}
          on:click={() => {
            settings.update((s) => ({ ...s, language: l }));
            if (l !== "auto") setLang(l);
          }}
        >
          {l === "auto" ? "Auto" : l.toUpperCase()}
        </button>
      {/each}
    </div>
  </section>

  <section class="glass">
    <h3>{$t("settings.accent")}</h3>
    <div class="accent-row">
      <input
        type="range"
        min="0"
        max="359"
        step="1"
        bind:value={$settings.accentHue}
      />
      <div
        class="swatch"
        style:background={`linear-gradient(135deg, hsl(${$settings.accentHue}, 100%, 72%), hsl(${($settings.accentHue + 32) % 360}, 95%, 72%))`}
      ></div>
    </div>

    <h3>{$t("settings.glassAlpha")}</h3>
    <input
      type="range"
      min="0.01"
      max="0.35"
      step="0.005"
      bind:value={$settings.glassAlpha}
    />

    <h3>{$t("settings.glassBlur")}</h3>
    <input
      type="range"
      min="0"
      max="40"
      step="1"
      bind:value={$settings.glassBlur}
    />

    <label class="toggle">
      <input type="checkbox" bind:checked={$settings.reduceMotion} />
      <span>{$t("settings.reduceMotion")}</span>
    </label>
  </section>

  <section class="glass">
    <h3>{$t("settings.customBg")}</h3>
    <div class="row">
      <button class="btn" on:click={() => pickImage("customBackground")}>
        <Icon name="upload" size={14} /> {$t("settings.customBg.pick")}
      </button>
      {#if $settings.customBackground}
        <button class="btn alt" on:click={() => settings.update((s) => ({ ...s, customBackground: null }))}>
          {$t("settings.customBg.clear")}
        </button>
      {/if}
    </div>
    {#if $settings.customBackground}
      <img class="preview" src={$settings.customBackground} alt="bg preview" />
    {/if}

    <h3>{$t("settings.customLogo")}</h3>
    <div class="row">
      <button class="btn" on:click={() => pickImage("customLogo")}>
        <Icon name="upload" size={14} /> {$t("settings.customLogo.pick")}
      </button>
      {#if $settings.customLogo}
        <button class="btn alt" on:click={() => settings.update((s) => ({ ...s, customLogo: null }))}>
          {$t("settings.customLogo.clear")}
        </button>
      {/if}
    </div>
    {#if $settings.customLogo}
      <img class="preview small" src={$settings.customLogo} alt="logo preview" />
    {/if}

    <label class="toggle">
      <input type="checkbox" bind:checked={$settings.offlineCache} />
      <span>{$t("settings.offlineCache")}</span>
    </label>
  </section>

  <section class="glass">
    <h3>{$t("settings.about")}</h3>
    <p>{$t("settings.aboutText")}</p>
    <p class="mono">myNoise Player · v0.1.0</p>
  </section>
</div>

<style>
  .view {
    padding: 16px 22px 60px;
    overflow: auto;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  h2 {
    font-size: 22px;
    font-weight: 600;
    margin: 0 0 4px;
    letter-spacing: -0.01em;
  }
  section {
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h3 {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--fg-dim);
    margin: 8px 0 4px;
  }
  .seg {
    display: flex;
    gap: 4px;
    background: rgba(255, 255, 255, 0.04);
    padding: 4px;
    border-radius: var(--r-pill);
    width: fit-content;
  }
  .seg button {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--fg-dim);
    padding: 6px 14px;
    font-size: 12px;
    border-radius: var(--r-pill);
    cursor: pointer;
  }
  .seg button.active {
    background: color-mix(in oklab, var(--accent) 45%, transparent);
    color: #fff;
  }
  .accent-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .swatch {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.15);
  }
  input[type="range"] {
    width: 100%;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    border-radius: var(--r-pill);
    font-size: 12px;
    cursor: pointer;
  }
  .btn:hover {
    background: rgba(255, 255, 255, 0.12);
  }
  .btn.alt {
    background: rgba(0, 0, 0, 0.2);
  }
  .preview {
    width: 100%;
    max-height: 140px;
    object-fit: cover;
    border-radius: var(--r-md);
    margin-top: 8px;
  }
  .preview.small {
    max-width: 120px;
    max-height: 60px;
    object-fit: contain;
  }
  .mono {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--fg-faint);
  }
</style>
