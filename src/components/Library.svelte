<script lang="ts">
  /**
   * Library view.
   *
   * Two presentation modes:
   *  – `embedded={false}`: the full library used when nothing is playing
   *    yet. Includes a paste-URL row and a roomier header.
   *  – `embedded={true}`: compact layout used inside the left Sheet
   *    overlay while the Player is active. The paste-URL row collapses
   *    into a tiny link-icon button that expands on demand, keeping the
   *    grid dense and scannable.
   *
   * Category chips render as pill buttons with a thin green underline
   * when active (the signature accent colour). No background-fill, so
   * the header stays quiet and the cards below do the talking.
   */
  import { CATALOG, CATEGORY_LABELS, type Category, type CatalogEntry } from "$lib/catalog";
  import { favourites } from "$lib/store/generator";
  import { userGenerators } from "$lib/store/userGenerators";
  import { t, lang } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import GenCard from "./GenCard.svelte";
  import { createEventDispatcher } from "svelte";

  export let embedded = false;

  const dispatch = createEventDispatcher<{ open: string }>();

  let query = "";
  let filter: Category | "all" | "fav" = "all";
  let pasteOpen = false;
  let customUrl = "";
  /** Set to true once the user has scrolled the card grid downward;
   *  drives the .scrolled class on the sticky header so it darkens
   *  into a readable well only when it's actually covering cards. */
  let scrolled = false;
  function onScroll(e: Event) {
    scrolled = (e.currentTarget as HTMLElement).scrollTop > 2;
  }

  /** Bundled CATALOG + user-added URL entries. The user-added ones are
   *  presented at the top so the most recently saved soundscape is the
   *  first thing visible after a paste. Duplicates (URL already in the
   *  bundled catalogue) are dropped. */
  $: combined = (() => {
    const bundled = new Set(CATALOG.map((c) => c.url));
    const userEntries: CatalogEntry[] = $userGenerators
      .filter((u) => !bundled.has(u.url))
      .map((u) => ({
        url: u.url,
        name: u.name,
        category: "custom" as Category,
        keywords: [...u.keywords, "custom", "saved"],
      }));
    return [...userEntries, ...CATALOG];
  })();

  $: entries = combined.filter((e) => {
    if (filter === "fav" && !$favourites.includes(e.url)) return false;
    if (filter !== "all" && filter !== "fav" && e.category !== filter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.url.toLowerCase().includes(q) ||
      e.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const CATS: Category[] = Object.keys(CATEGORY_LABELS) as Category[];
</script>

<div class="library" class:embedded on:scroll={onScroll}>
  <header class="head" class:scrolled>
    <div class="search-row">
      <Icon name="search" size={15} />
      <input
        type="search"
        placeholder={$t("library.search")}
        bind:value={query}
        autofocus={!embedded}
      />
      <button
        class="paste-toggle"
        class:active={pasteOpen}
        title={$t("library.customUrl")}
        on:click={() => (pasteOpen = !pasteOpen)}
        aria-label={$t("library.customUrl")}
      >
        <Icon name="link" size={14} />
      </button>
    </div>

    {#if pasteOpen}
      <div class="paste">
        <input
          type="url"
          placeholder={$t("library.paste")}
          bind:value={customUrl}
          on:keydown={(e) => {
            if (e.key === "Enter" && customUrl.includes("mynoise")) {
              dispatch("open", customUrl);
              customUrl = "";
              pasteOpen = false;
            }
          }}
        />
        <button
          class="open"
          disabled={!customUrl.includes("mynoise")}
          on:click={() => {
            if (customUrl) {
              dispatch("open", customUrl);
              customUrl = "";
              pasteOpen = false;
            }
          }}
        >
          {$t("library.open")}
        </button>
      </div>
    {/if}

    <div class="chips">
      <button class:active={filter === "all"} on:click={() => (filter = "all")}>
        {$t("library.all")}
      </button>
      <button class:active={filter === "fav"} on:click={() => (filter = "fav")}>
        <Icon name="heart" size={11} /> {$t("library.favourites")}
      </button>
      {#each CATS as c}
        <button class:active={filter === c} on:click={() => (filter = c)}>
          <span class="icon-emoji" aria-hidden="true">{CATEGORY_LABELS[c].icon}</span>
          {CATEGORY_LABELS[c][$lang === "ru" ? "ru" : "en"]}
        </button>
      {/each}
    </div>
  </header>

  {#if entries.length === 0}
    <div class="empty">{$t("library.empty")}</div>
  {:else}
    <div class="grid" class:compact={embedded}>
      {#each entries as e (e.url)}
        <GenCard
          entry={e}
          favourite={$favourites.includes(e.url)}
          on:open={() => dispatch("open", e.url)}
          on:toggleFav={() => {
            favourites.update((l) =>
              l.includes(e.url) ? l.filter((x) => x !== e.url) : [...l, e.url],
            );
          }}
        />
      {/each}
    </div>
  {/if}
</div>

<style>
  .library {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
    height: 100%;
    overflow: auto;
    /* Inner content is centred in a max-width column so the grid
       doesn't sprawl across ultra-wide windows. The aesthetic intent
       is "balanced page" — head, search row, chips and grid all share
       the same centred axis instead of clinging to the left edge. */
    padding: 10px 18px 40px;
  }
  .library.embedded {
    padding: 0 4px 12px;
    gap: 10px;
  }
  .library > * {
    width: 100%;
    max-width: var(--page-max-width);
    margin-inline: auto;
  }

  /* Sticky header. Transparent at scrollTop=0 so nothing obstructs the
     hero area, then smoothly darkens into a readable glass well once
     cards start sliding underneath it. */
  .head {
    position: sticky;
    top: 0;
    /* z-index lifted to 10 and wrapped in its own stacking context
       via `isolation: isolate`. A card's `.meta { z-index: 2 }`
       bubbles up to the nearest positioned ancestor — `.card` has
       `position: relative` but no z-index, so until we isolate the
       header, tied z-indices fell back to DOM order and cards
       painted on top of the scrolled header. */
    z-index: 10;
    isolation: isolate;
    padding: 10px 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    background: transparent;
    border-radius: 12px;
    transition:
      background 0.32s ease,
      backdrop-filter 0.32s ease,
      box-shadow 0.32s ease;
  }
  .head.scrolled {
    /* Heavy frosted-glass well — the goal is that the user can still
       *see* the category tiles drifting underneath, but through a
       huge blur. So the dark fill is deliberately subtle (0.28) and
       almost all separation comes from blur(120) + saturate. This is
       how macOS menu bars read over a colourful wallpaper. */
    background: rgba(10, 14, 20, 0.28);
    backdrop-filter: blur(120px) saturate(220%);
    -webkit-backdrop-filter: blur(120px) saturate(220%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.08),
      0 12px 32px rgba(0, 0, 0, 0.45);
  }
  /* Second blur layer rendered *behind* the fill. Chromium clamps a
     single `backdrop-filter: blur()` around ~60 px on most GPUs; a
     second pseudo-element that also hosts a backdrop-filter stacks
     its blur on top, pushing the effective radius past the cap and
     giving the "ОЧЕНЬ СИЛЬНОЕ РАЗМЫТИЕ" the user asked for. */
  .head.scrolled::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    backdrop-filter: blur(100px);
    -webkit-backdrop-filter: blur(100px);
    pointer-events: none;
    z-index: -1;
  }
  .library.embedded .head {
    padding: 6px 6px 4px;
  }
  .library.embedded .head.scrolled {
    background: rgba(0, 0, 0, 0.34);
  }

  .search-row {
    display: flex;
    align-items: center;
    gap: 8px;
    color: rgba(255, 255, 255, 0.8);
    padding: 6px 12px;
    background: rgba(0, 0, 0, 0.32);
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    transition: border-color 0.22s ease, background 0.22s ease;
  }
  .search-row:focus-within {
    border-color: color-mix(in oklab, var(--accent-green) 60%, transparent);
    background: rgba(255, 255, 255, 0.06);
  }
  .search-row input {
    flex: 1;
    appearance: none;
    background: transparent;
    border: 0;
    font-size: 13px;
    color: var(--fg);
    padding: 2px 0;
  }
  .search-row input:focus {
    outline: none;
  }
  .paste-toggle {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--fg-faint);
    width: 22px;
    height: 22px;
    border-radius: 999px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: color 0.2s ease, background 0.2s ease;
  }
  .paste-toggle:hover,
  .paste-toggle.active {
    color: var(--accent-green);
    background: rgba(255, 255, 255, 0.05);
  }

  .paste {
    display: flex;
    gap: 6px;
    animation: slide-down 0.22s var(--spring) both;
  }
  .paste input {
    flex: 1;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 999px;
    padding: 7px 12px;
    color: var(--fg);
    font-size: 12px;
    font-family: var(--font-mono);
  }
  .paste input:focus {
    outline: none;
    border-color: var(--accent-green);
  }
  .open {
    background: color-mix(in oklab, var(--accent-green) 35%, transparent);
    border: 1px solid color-mix(in oklab, var(--accent-green) 50%, transparent);
    color: #fff;
    padding: 6px 14px;
    border-radius: 999px;
    cursor: pointer;
    font-size: 12px;
    transition: background 0.22s ease, transform 0.28s var(--spring);
  }
  .open:hover:not(:disabled) {
    background: color-mix(in oklab, var(--accent-green) 55%, transparent);
    transform: translateY(-1px);
  }
  .open:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 3px 10px;
    padding-bottom: 2px;
  }
  /* Chips auto-invert via mix-blend-difference so they stay readable
     against whatever card / backdrop sits behind them — brightest
     hover state is pure white and always has max contrast. */
  .chips button {
    appearance: none;
    background: transparent;
    color: #fff;
    mix-blend-mode: difference;
    border: 0;
    font-size: 11px;
    padding: 4px 2px 6px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    position: relative;
    opacity: 0.72;
    transition: opacity 0.2s ease, transform 0.25s var(--spring-soft);
  }
  .chips button:hover {
    opacity: 1;
    transform: translateY(-1px);
  }
  .chips button.active {
    opacity: 1;
  }
  .chips button::after {
    content: "";
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 0;
    height: 2px;
    border-radius: 2px;
    background: var(--accent-green);
    transform: scaleX(0);
    transform-origin: center;
    transition: transform 0.32s var(--spring);
  }
  .chips button.active {
    color: #fff;
  }
  .chips button.active::after {
    transform: scaleX(1);
  }
  .icon-emoji {
    font-size: 12px;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.4));
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 12px;
  }
  .grid.compact {
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 10px;
  }

  .empty {
    text-align: center;
    padding: 40px 0;
    color: rgba(255, 255, 255, 0.82);
    font-size: 13px;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
  }

  @keyframes slide-down {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
