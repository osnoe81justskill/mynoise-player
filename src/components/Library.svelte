<script lang="ts">
  import { CATALOG, CATEGORY_LABELS, type Category } from "$lib/catalog";
  import { favourites } from "$lib/store/generator";
  import { t, lang } from "$lib/i18n";
  import Icon from "./glass/Icon.svelte";
  import GenCard from "./GenCard.svelte";
  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher<{ open: string }>();

  let query = "";
  let filter: Category | "all" | "fav" = "all";

  $: entries = CATALOG.filter((e) => {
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
  let customUrl = "";
</script>

<div class="library">
  <header class="head glass">
    <div class="search-row">
      <Icon name="search" size={16} />
      <input
        type="search"
        placeholder={$t("library.search")}
        bind:value={query}
        autofocus
      />
    </div>
    <div class="chips">
      <button class:active={filter === "all"} on:click={() => (filter = "all")}>
        {$t("library.all")}
      </button>
      <button class:active={filter === "fav"} on:click={() => (filter = "fav")}>
        <Icon name="heart" size={12} /> {$t("library.favourites")}
      </button>
      {#each CATS as c}
        <button class:active={filter === c} on:click={() => (filter = c)}>
          <span class="icon-emoji" aria-hidden="true">{CATEGORY_LABELS[c].icon}</span>
          {CATEGORY_LABELS[c][$lang === "ru" ? "ru" : "en"]}
        </button>
      {/each}
    </div>
    <div class="paste">
      <input
        type="url"
        placeholder={$t("library.paste")}
        bind:value={customUrl}
        on:keydown={(e) => {
          if (e.key === "Enter" && customUrl.includes("mynoise")) {
            dispatch("open", customUrl);
            customUrl = "";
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
          }
        }}
      >
        {$t("library.open")}
      </button>
    </div>
  </header>

  {#if entries.length === 0}
    <div class="empty">{$t("library.empty")}</div>
  {:else}
    <div class="grid">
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
    gap: 18px;
    width: 100%;
    height: 100%;
    overflow: auto;
    padding: 10px 18px 40px;
  }
  .head {
    position: sticky;
    top: 0;
    z-index: 2;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .search-row {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--fg-dim);
  }
  .search-row input {
    flex: 1;
    appearance: none;
    background: transparent;
    border: 0;
    font-size: 14px;
    color: var(--fg);
    padding: 4px 0;
  }
  .search-row input:focus {
    outline: none;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chips button {
    background: rgba(255, 255, 255, 0.04);
    color: var(--fg-dim);
    border: 1px solid rgba(255, 255, 255, 0.08);
    font-size: 11px;
    padding: 4px 10px;
    border-radius: var(--r-pill);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: background 0.2s ease, color 0.2s ease;
  }
  .chips button:hover {
    color: var(--fg);
  }
  .chips button.active {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    color: #fff;
    border-color: transparent;
  }
  .paste {
    display: flex;
    gap: 6px;
  }
  .paste input {
    flex: 1;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: var(--r-pill);
    padding: 8px 14px;
    color: var(--fg);
    font-size: 12px;
    font-family: var(--font-mono);
  }
  .paste input:focus {
    outline: none;
    border-color: var(--accent);
  }
  .open {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    border: 1px solid color-mix(in oklab, var(--accent) 60%, transparent);
    color: #fff;
    padding: 6px 16px;
    border-radius: var(--r-pill);
    cursor: pointer;
    font-size: 12px;
  }
  .open:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .icon-emoji {
    font-size: 12px;
  }
  .empty {
    text-align: center;
    color: var(--fg-faint);
    padding: 80px 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 14px;
  }
</style>
