<script lang="ts">
  /**
   * Settings overlay.
   *
   * Dense, compact layout. Uses a responsive 2-column grid above 720 px
   * so short toggles don't consume full-width rows, and stacks to a
   * single column on narrow sheets. Every section is framed by a faint
   * glass panel; section titles are tiny uppercase labels.
   *
   * Includes the v0.2 Cache panel (policy + size + clear) and the
   * bundled-backgrounds gallery.
   */
  import { settings, applySettingsToRoot, type Theme } from "$lib/store/settings";
  import { setLang, t, type Lang } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import { open as pickFile } from "@tauri-apps/plugin-dialog";
  import { isTauri } from "$lib/tauri";
  import { invoke, convertFileSrc } from "@tauri-apps/api/core";
  import {
    diskCacheSize,
    clearDiskCache,
    setCachePolicy,
    type CachePolicy,
  } from "$lib/audio/bufferCache";
  import { onMount } from "svelte";
  import { BUNDLED_BACKGROUNDS } from "$lib/assets/backgrounds";

  $: applySettingsToRoot($settings);

  async function pickImage(key: "customBackground" | "customLogo") {
    let path: string | null = null;
    if (isTauri()) {
      const picked = await pickFile({
        multiple: false,
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] }],
      });
      if (typeof picked === "string") {
        // Tauri 2's `convertFileSrc` returns the platform-correct asset
        // protocol URL (`https://asset.localhost/...` on Windows) which
        // the webview can `<img src=...>` directly. The earlier custom
        // helper hand-rolled `asset://localhost/...` and only worked on
        // macOS WKWebView — Edge/WebView2 on Windows refused it, which
        // is why the picker silently did nothing. The asset-protocol
        // scope `**/*` in tauri.conf.json already authorises arbitrary
        // user-picked images, so no other change is needed.
        path = convertFileSrc(picked);
      }
    } else {
      const f = await pickFileBrowser();
      if (f) path = await readAsDataUrl(f);
    }
    if (path) {
      // Set + auto-pin so the picture survives starting a generator —
      // the user just told us this image is the one they want; pinning
      // keeps it visible even when generator art would normally win.
      settings.update((s) => {
        // For background picks, also remember the image in the
        // persisted gallery so the user can flick back to it later
        // without re-picking from disk. Newest first, deduplicated,
        // capped at SAVED_BG_LIMIT.
        let savedBackgrounds = s.savedBackgrounds ?? [];
        if (key === "customBackground" && path) {
          const without = savedBackgrounds.filter((p) => p !== path);
          savedBackgrounds = [path, ...without].slice(0, SAVED_BG_LIMIT);
        }
        return {
          ...s,
          [key]: path,
          ...(key === "customBackground" ? { pinBackground: true, savedBackgrounds } : {}),
        };
      });
    }
  }

  /** Maximum number of user-uploaded background images we keep in
   *  persisted settings. data-URLs are large (often hundreds of KB
   *  each), so we cap the gallery to keep localStorage from overflowing
   *  on heavy users. */
  const SAVED_BG_LIMIT = 12;

  function pickSaved(src: string) {
    settings.update((s) => ({
      ...s,
      customBackground: src,
      pinBackground: true,
    }));
  }
  function removeSaved(src: string) {
    settings.update((s) => {
      const savedBackgrounds = (s.savedBackgrounds ?? []).filter((p) => p !== src);
      // If the removed entry was also the active background, fall back
      // to the soundscape's own art so the user doesn't end up with a
      // dangling reference (the file may already be gone).
      const customBackground = s.customBackground === src ? null : s.customBackground;
      const pinBackground = customBackground ? s.pinBackground : false;
      return { ...s, savedBackgrounds, customBackground, pinBackground };
    });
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

  const THEMES: Theme[] = ["auto", "dark", "light"];
  const LANGS: (Lang | "auto")[] = ["auto", "en", "ru"];
  const CACHE_MODES: CachePolicy["mode"][] = ["session", "temp", "permanent", "favouritesOnly"];

  let cacheSize = 0;
  let cacheCount = 0;
  let defaultCacheDir = "";
  let busy = false;

  async function refreshCache() {
    const r = await diskCacheSize();
    cacheSize = r.bytes;
    cacheCount = r.count;
  }
  onMount(async () => {
    if (isTauri()) {
      try {
        defaultCacheDir = await invoke<string>("default_cache_dir");
      } catch {
        /* empty */
      }
    }
    refreshCache();
  });

  function humanSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  }

  async function pickCacheFolder() {
    if (!isTauri()) return;
    const picked = await pickFile({ directory: true, multiple: false });
    if (typeof picked === "string") {
      // Register the picked folder with the Rust side so subsequent
      // write_cache_file / read_cache_file commands accept it.
      try {
        await invoke("register_cache_dir", { path: picked });
      } catch (e) {
        console.warn("register_cache_dir failed", e);
        return;
      }
      settings.update((s) => ({
        ...s,
        cache: { mode: "permanent", path: picked },
      }));
    }
  }
  async function openCacheFolder() {
    if (!isTauri()) return;
    const path =
      $settings.cache.mode === "permanent" ? $settings.cache.path : defaultCacheDir;
    if (!path) return;
    await invoke("open_folder", { path });
  }
  async function clearAll() {
    busy = true;
    await clearDiskCache("all");
    busy = false;
    refreshCache();
  }
  async function clearNonFav() {
    busy = true;
    await clearDiskCache("nonFavourite");
    busy = false;
    refreshCache();
  }

  function setMode(m: CachePolicy["mode"]) {
    let next: CachePolicy;
    if (m === "permanent") {
      next = {
        mode: "permanent",
        path: $settings.cache.mode === "permanent" ? $settings.cache.path : defaultCacheDir,
      };
    } else if (m === "session") {
      next = { mode: "session" };
    } else if (m === "temp") {
      next = { mode: "temp" };
    } else {
      next = { mode: "favouritesOnly" };
    }
    settings.update((s) => ({ ...s, cache: next }));
    setCachePolicy(next);
    refreshCache();
  }

  function pickBundled(id: string, src: string) {
    settings.update((s) => ({ ...s, customBackground: src, pinBackground: true }));
  }
  function useSoundscape() {
    settings.update((s) => ({ ...s, customBackground: null, pinBackground: false }));
  }
</script>

<div class="view">
  <h2>{$t("settings.title")}</h2>

  <div class="grid">
    <section class="card">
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

    <section class="card">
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

      <div class="slider-row">
        <div class="slider-head">
          <span class="slider-label">{$t("settings.glassAlpha")}</span>
          <span class="slider-value">{$settings.glassAlpha.toFixed(3)}</span>
        </div>
        <input
          type="range"
          min="0.01"
          max="0.35"
          step="0.002"
          bind:value={$settings.glassAlpha}
        />
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span class="slider-label">{$t("settings.glassBlur")}</span>
          <span class="slider-value">{$settings.glassBlur}px</span>
        </div>
        <input
          type="range"
          min="0"
          max="40"
          step="1"
          bind:value={$settings.glassBlur}
        />
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span class="slider-label">{$t("settings.glassSaturation")}</span>
          <span class="slider-value">{$settings.glassSaturation}%</span>
        </div>
        <input
          type="range"
          min="100"
          max="220"
          step="1"
          bind:value={$settings.glassSaturation}
        />
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span class="slider-label">{$t("settings.glassBorder")}</span>
          <span class="slider-value">{$settings.glassBorderAlpha.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min="0"
          max="0.6"
          step="0.01"
          bind:value={$settings.glassBorderAlpha}
        />
      </div>

      <div class="slider-row">
        <div class="slider-head">
          <span class="slider-label">{$t("settings.windowRadius")}</span>
          <span class="slider-value">{$settings.windowRadius}px</span>
        </div>
        <input
          type="range"
          min="0"
          max="28"
          step="1"
          bind:value={$settings.windowRadius}
        />
      </div>

      <h3>{$t("settings.buttonStyle")}</h3>
      <div class="seg">
        <button
          class:active={$settings.glassButtonStyle === "auto"}
          on:click={() => settings.update((s) => ({ ...s, glassButtonStyle: "auto" }))}
        >{$t("settings.buttonStyle.auto")}</button>
        <button
          class:active={$settings.glassButtonStyle === "frost"}
          on:click={() => settings.update((s) => ({ ...s, glassButtonStyle: "frost" }))}
        >{$t("settings.buttonStyle.frost")}</button>
        <button
          class:active={$settings.glassButtonStyle === "dense"}
          on:click={() => settings.update((s) => ({ ...s, glassButtonStyle: "dense" }))}
        >{$t("settings.buttonStyle.dense")}</button>
      </div>

      <h3>{$t("settings.density")}</h3>
      <div class="seg">
        <button
          class:active={$settings.density === "comfortable"}
          on:click={() => settings.update((s) => ({ ...s, density: "comfortable" }))}
        >{$t("settings.density.comfortable")}</button>
        <button
          class:active={$settings.density === "compact"}
          on:click={() => settings.update((s) => ({ ...s, density: "compact" }))}
        >{$t("settings.density.compact")}</button>
      </div>

      <h3>{$t("settings.pump")}</h3>
      <p class="hint">{$t("settings.pump.hint")}</p>
      <div class="pump-grid">
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.pumpTabs} />
          <span>{$t("settings.pump.tabs")}</span>
        </label>
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.pumpTitlebar} />
          <span>{$t("settings.pump.titlebar")}</span>
        </label>
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.pumpRail} />
          <span>{$t("settings.pump.rail")}</span>
        </label>
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.pumpGrip} />
          <span>{$t("settings.pump.grip")}</span>
        </label>
      </div>

      <label class="toggle">
        <input type="checkbox" bind:checked={$settings.reduceMotion} />
        <span>{$t("settings.reduceMotion")}</span>
      </label>

      <label class="toggle">
        <input type="checkbox" bind:checked={$settings.closeToTray} />
        <span>{$t("settings.closeToTray")}</span>
      </label>
    </section>

    <section class="card span-2">
      <h3>{$t("settings.backgrounds")}</h3>
      <div class="bundles">
        <button
          class="bundle"
          class:active={$settings.customBackground === null}
          on:click={useSoundscape}
          title={$t("settings.backgrounds.useSoundscape")}
        >
          <div class="bundle-img gradient" style:background="linear-gradient(135deg, #8ecaff, #4a5aff)"></div>
          <span>{$t("settings.backgrounds.useSoundscape")}</span>
        </button>
        {#each BUNDLED_BACKGROUNDS as bg}
          <button
            class="bundle"
            class:active={$settings.customBackground === bg.src}
            on:click={() => pickBundled(bg.id, bg.src)}
            title={bg.name}
          >
            <div class="bundle-img" style:background={bg.preview}></div>
            <span>{bg.name}</span>
          </button>
        {/each}
      </div>
      <div class="row">
        <button class="btn" on:click={() => pickImage("customBackground")}>
          <Icon name="upload" size={14} /> {$t("settings.customBg.pick")}
        </button>
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.pinBackground} />
          <span>{$t("settings.backgrounds.pin")}</span>
        </label>
        <label class="toggle compact">
          <input type="checkbox" bind:checked={$settings.bgPostProcess} />
          <span>{$t("settings.backgrounds.postProcess")}</span>
        </label>
      </div>

      <h3>{$t("settings.savedBackgrounds")}</h3>
      {#if ($settings.savedBackgrounds ?? []).length === 0}
        <p class="hint">{$t("settings.savedBackgrounds.empty")}</p>
      {:else}
        <div class="bundles">
          {#each ($settings.savedBackgrounds ?? []) as src (src)}
            <div class="saved-wrap">
              <button
                class="bundle"
                class:active={$settings.customBackground === src}
                on:click={() => pickSaved(src)}
                title={$t("settings.customBg")}
              >
                <img class="bundle-img" src={src} alt="" />
              </button>
              <button
                class="saved-x"
                on:click={() => removeSaved(src)}
                title={$t("settings.savedBackgrounds.remove")}
                aria-label={$t("settings.savedBackgrounds.remove")}
              >
                <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M1 1l8 8 M9 1l-8 8" />
                </svg>
              </button>
            </div>
          {/each}
        </div>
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
    </section>

    <section class="card">
      <h3>{$t("settings.audioHost")}</h3>
      <p class="hint">{$t("settings.audioHost.hint")}</p>
      <div class="seg">
        <button
          class:active={$settings.audioHost === "https://mynoise.net"}
          on:click={() =>
            settings.update((s) => ({ ...s, audioHost: "https://mynoise.net" }))}
        >mynoise.net</button>
        <button
          class:active={$settings.audioHost === "https://mynoise.world"}
          on:click={() =>
            settings.update((s) => ({ ...s, audioHost: "https://mynoise.world" }))}
        >mynoise.world</button>
      </div>
    </section>

    <section class="card span-2">
      <h3>{$t("settings.cache")}</h3>
      <div class="seg">
        {#each CACHE_MODES as m}
          <button
            class:active={$settings.cache.mode === m}
            on:click={() => setMode(m)}
          >
            {$t(`settings.cache.mode.${m}`)}
          </button>
        {/each}
      </div>

      {#if $settings.cache.mode === "permanent"}
        <div class="row">
          <div class="path mono">
            {$settings.cache.mode === "permanent" ? $settings.cache.path : ""}
          </div>
          <button class="btn" on:click={pickCacheFolder}>
            {$t("settings.cache.pickFolder")}
          </button>
          <button class="btn alt" on:click={openCacheFolder}>
            {$t("settings.cache.open")}
          </button>
        </div>
      {/if}

      <div class="cache-stats">
        <span>{$t("settings.cache.size")}:</span>
        <strong>{humanSize(cacheSize)}</strong>
        {#if cacheCount > 0}
          <span class="dim">· {cacheCount}</span>
        {/if}
      </div>

      <div class="row">
        <button class="btn alt" disabled={busy} on:click={clearNonFav}>
          {$t("settings.cache.clearNonFav")}
        </button>
        <button class="btn alt danger" disabled={busy} on:click={clearAll}>
          {$t("settings.cache.clear")}
        </button>
      </div>
    </section>

    <section class="card span-2 about">
      <h3>{$t("settings.about")}</h3>
      <p>{$t("settings.aboutText")}</p>
      <p class="mono">myNoise Player · v0.2.6</p>
    </section>
  </div>
</div>

<style>
  .view {
    padding: 6px 10px 20px;
    overflow: auto;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h2 {
    font-size: 18px;
    font-weight: 600;
    margin: 0 0 2px;
    letter-spacing: -0.01em;
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
  }
  @media (min-width: 720px) {
    .grid {
      grid-template-columns: 1fr 1fr;
    }
    .span-2 {
      grid-column: span 2;
    }
  }
  /* Concentric-corner card following Apple HIG.
     Sheet container uses --r-lg (28px) with ~8px gap between it and
     this card, so the card's outer radius is 28 - 8 = 20 on paper,
     but at the card's narrow inner heights (~80px) that reads as
     "pill-like" to the eye. Step down to --r-sm (14px) for a
     clearly rectangular squircle and pad the content out so nothing
     crowds the rounded edge. */
  .card {
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: var(--r-sm);
  }
  h3 {
    font-size: 10px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--fg-faint);
    margin: 4px 0 2px;
  }
  /* Segmented well. Follows Apple HIG concentric-corner rule —
     outer card is --r-sm (14px) with 14px padding, so the well's
     own corners need to read as *less* rounded than the card, not
     as a pill. --r-xs (10px) is the correct concentric step. Inner
     buttons step once more to --r-xxs (6px) so the highlight
     never looks like it's about to escape the container. */
  .seg {
    display: flex;
    gap: 2px;
    background: rgba(0, 0, 0, 0.32);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    padding: 3px;
    border-radius: var(--r-xs);
    width: fit-content;
    flex-wrap: wrap;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  }
  .seg button {
    appearance: none;
    border: 0;
    background: transparent;
    color: rgba(255, 255, 255, 0.72);
    padding: 5px 12px;
    font-size: 11px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.22s ease, color 0.22s ease;
  }
  .seg button:hover {
    color: #fff;
  }
  /* Active chip — gentle pressed-in glass tile. Uses the same small
     corner as the idle state so the selection doesn't optically
     balloon into a pill inside a rectangle. */
  .seg button.active {
    background: rgba(255, 255, 255, 0.14);
    color: #fff;
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.18),
      inset 0 1px 0 rgba(255, 255, 255, 0.12);
  }
  .accent-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  /* Stacked slider row — label + readout on one line above, the
     range track on its own full-width line below. A single-row grid
     like we had before meant the range shared horizontal space with
     the label on narrow sheets, so clicking anywhere left of centre
     landed on the track's very start and snapped the value to its
     minimum. Full-width track fixes that and makes fine adjustment
     possible everywhere the panel is shown. */
  .slider-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 11px;
  }
  .slider-row input[type="range"] {
    width: 100%;
    accent-color: #fff;
  }
  .slider-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10px;
  }
  .slider-label {
    color: var(--fg-dim);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-size: 9.5px;
  }
  .slider-value {
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: var(--fg);
    font-size: 11px;
  }
  .swatch {
    width: 28px;
    height: 28px;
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
  .hint {
    margin: -2px 0 4px;
    font-size: 11px;
    line-height: 1.45;
    color: var(--fg-faint);
  }
  .pump-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
  }
  .toggle.compact {
    font-size: 11px;
  }
  .row {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 12px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    border-radius: var(--r-pill);
    font-size: 11px;
    cursor: pointer;
    transition: background 0.22s ease;
  }
  .btn:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.12);
  }
  .btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .btn.alt {
    background: rgba(0, 0, 0, 0.2);
  }
  .btn.alt.danger:hover {
    background: rgba(230, 80, 80, 0.25);
    color: #ffcaca;
  }

  .bundles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 8px;
  }
  .bundle {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--fg-dim);
    padding: 0;
    font-size: 10.5px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    transition: transform 0.3s var(--spring);
  }
  .bundle:hover {
    transform: translateY(-2px);
    color: var(--fg);
  }
  .bundle-img {
    aspect-ratio: 16 / 10;
    border-radius: 10px;
    box-shadow:
      0 8px 20px rgba(0, 0, 0, 0.4),
      inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    transition: box-shadow 0.3s ease;
    /* When the bundle-img is an actual <img> (saved gallery) instead
       of a `style:background` div (bundled previews), make sure the
       picture cover-fits the slot. Has no effect on the gradient
       previews because they have no intrinsic size. */
    object-fit: cover;
    object-position: center;
    width: 100%;
    display: block;
  }
  .saved-wrap {
    position: relative;
    display: flex;
  }
  .saved-wrap .bundle {
    flex: 1;
  }
  .saved-x {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 18px;
    height: 18px;
    appearance: none;
    border: 0;
    border-radius: 999px;
    background: rgba(0, 0, 0, 0.55);
    color: rgba(255, 255, 255, 0.92);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.2s ease, background 0.2s ease;
  }
  .saved-wrap:hover .saved-x,
  .saved-x:focus-visible {
    opacity: 1;
  }
  .saved-x:hover {
    background: rgba(220, 70, 90, 0.85);
  }
  .bundle.active .bundle-img {
    box-shadow:
      0 12px 28px rgba(0, 0, 0, 0.55),
      inset 0 0 0 2px var(--accent-green);
  }
  .bundle.active {
    color: #fff;
  }

  .cache-stats {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  .cache-stats strong {
    color: var(--fg);
    font-weight: 600;
  }
  .dim {
    color: var(--fg-faint);
  }
  .path {
    flex: 1;
    min-width: 0;
    padding: 5px 10px;
    background: rgba(0, 0, 0, 0.25);
    border-radius: 8px;
    font-size: 10.5px;
    color: var(--fg-dim);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .preview.small {
    max-width: 96px;
    max-height: 48px;
    object-fit: contain;
  }
  .mono {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--fg-faint);
  }
  .about p {
    margin: 4px 0;
    font-size: 12px;
    color: var(--fg-dim);
    line-height: 1.5;
  }
</style>
