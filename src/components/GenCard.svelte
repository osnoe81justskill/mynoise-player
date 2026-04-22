<script lang="ts">
  import type { CatalogEntry } from "$lib/catalog";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";

  export let entry: CatalogEntry;
  export let favourite = false;

  const dispatch = createEventDispatcher<{ open: void; toggleFav: void }>();

  /** Try to infer a background thumbnail from the URL's slug.
      mynoise serves `/Data/{CODE}/album@128.jpg` when available. */
  $: shortcode = inferShortcode(entry.url);
  $: thumb = shortcode ? `https://mynoise.net/Data/${shortcode}/album@128.jpg` : null;

  function inferShortcode(url: string): string | null {
    // Community & custom URLs don't expose one — fallback to a gradient.
    const u = new URL(url);
    const m = u.pathname.match(/NoiseMachines\/(\w+)\.php/);
    if (!m) return null;
    const slug = m[1];
    // Best-effort: mynoise uses UPPERCASE shortcodes derived from the slug.
    // A few well-known mappings here; rest fall through to the slug upper-case.
    const MAP: Record<string, string> = {
      polarExpeditionSoundscapeGenerator: "POLAREXPEDITION",
      rainNoiseGenerator: "RAIN",
      thunderNoiseGenerator: "THUNDER",
      oceanNoiseGenerator: "OCEAN",
      fireNoiseGenerator: "FIRE",
      windNoiseGenerator: "WIND",
      stormSoundGenerator: "STORM",
      rainforestNoiseGenerator: "RAINFOREST",
      campingRainNoiseGenerator: "CAMPINGRAIN",
      customRainOnWindow: "WINDOWRAIN",
      summerNightThunderNoiseGenerator: "SUMMERSTORM",
      industrialRevolutionNoiseGenerator: "INDUSTRIAL",
      hurricaneSoundGenerator: "HURRICANE",
      jungleNoiseGenerator: "JUNGLE",
      saharaWindNoiseGenerator: "SAHARA",
      pebbleBeachNoiseGenerator: "PEBBLES",
      deepOceanSoundscapeGenerator: "DEEPOCEAN",
      tidalNoiseGenerator: "TIDAL",
      railroadNoiseGenerator: "RAILROAD",
      pianoSoundscapePlayer: "PIANO",
      bagpipesDroneGenerator: "BAGPIPES",
      gregorianChoirGenerator: "GREGORIAN",
      fireplaceSoundGenerator: "FIREPLACE",
    };
    return MAP[slug] ?? null;
  }

  let imgFailed = false;
</script>

<button class="card glass" on:click={() => dispatch("open")}>
  <div class="thumb">
    {#if thumb && !imgFailed}
      <img src={thumb} alt="" on:error={() => (imgFailed = true)} loading="lazy" />
    {:else}
      <div class="fallback" style:--h={(entry.name.length * 47) % 360}></div>
    {/if}
  </div>
  <div class="meta">
    <div class="name" title={entry.name}>{entry.name}</div>
    <div class="cat">{entry.category}</div>
  </div>
  <button
    class="fav"
    class:on={favourite}
    on:click|stopPropagation={() => dispatch("toggleFav")}
    aria-label="favorite"
  >
    <Icon name={favourite ? "heart-filled" : "heart"} size={14} />
  </button>
</button>

<style>
  .card {
    text-align: left;
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
    cursor: pointer;
    transition: transform 0.35s var(--spring), box-shadow 0.3s ease;
    appearance: none;
    border: 0;
    background: rgba(255, 255, 255, 0.03);
    color: var(--fg);
  }
  .card:hover {
    transform: translateY(-3px) scale(1.01);
  }
  .card:active {
    transform: translateY(0) scale(0.99);
    transition-duration: 0.12s;
  }
  .thumb {
    aspect-ratio: 16 / 10;
    background: rgba(255, 255, 255, 0.04);
    position: relative;
    overflow: hidden;
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.8s var(--spring-soft);
  }
  .card:hover .thumb img {
    transform: scale(1.06);
  }
  .fallback {
    width: 100%;
    height: 100%;
    background: linear-gradient(
      135deg,
      hsl(var(--h), 70%, 55%),
      hsl(calc(var(--h) + 40), 70%, 35%)
    );
  }
  .meta {
    padding: 10px 14px 12px;
  }
  .name {
    font-size: 13px;
    font-weight: 500;
    color: var(--fg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cat {
    font-size: 10.5px;
    color: var(--fg-faint);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-top: 2px;
  }
  .fav {
    position: absolute;
    top: 8px;
    right: 8px;
    background: rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(6px);
    border: 0;
    border-radius: 999px;
    width: 28px;
    height: 28px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.2s ease, transform 0.3s var(--spring-soft);
  }
  .card:hover .fav,
  .fav.on {
    opacity: 1;
  }
  .fav.on {
    color: #ff6577;
  }
</style>
