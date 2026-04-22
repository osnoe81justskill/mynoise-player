<script lang="ts">
  /**
   * Generator card used by the Library grid.
   *
   * Images coming from mynoise.net are low-resolution and often a bit
   * dull. We rescue them with a two-pass CSS composite:
   *
   *   1. Base pass:   contrast 1.22 + saturate 1.28 + hue-rotate −12°
   *                   to give every thumbnail a slight cool-magenta tint
   *                   (the "cinematic" look the user referenced).
   *   2. Bloom pass:  duplicate layer with brightness(1.6) + contrast(2)
   *                   and blur(18px), blended in "screen" at 0.55 alpha.
   *                   This only lights up the already-bright pixels (the
   *                   sky / neon / specular highlights), faking the
   *                   Threshold → Gaussian Blur → Screen pipeline from
   *                   photo editors without any canvas work.
   *
   * Cards are squircle-clipped (r = 18px) and float on a deep, soft
   * shadow. The card name is rendered on a dark gradient strip so it
   * always stays readable against the composite.
   */
  import type { CatalogEntry } from "$lib/catalog";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";

  export let entry: CatalogEntry;
  export let favourite = false;

  const dispatch = createEventDispatcher<{ open: void; toggleFav: void }>();

  $: shortcode = inferShortcode(entry.url);
  /** mynoise serves `/Data/{CODE}/album@256.jpg`. Fallback to 128 if that
   *  404s. If both fail we show a colourful gradient card. */
  $: thumbHi = shortcode ? `https://mynoise.net/Data/${shortcode}/album@256.jpg` : null;
  $: thumbLo = shortcode ? `https://mynoise.net/Data/${shortcode}/album@128.jpg` : null;

  function inferShortcode(url: string): string | null {
    try {
      const u = new URL(url);
      const m = u.pathname.match(/NoiseMachines\/(\w+)\.php/);
      if (!m) return null;
      const slug = m[1];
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
    } catch {
      return null;
    }
  }

  let imgFailed = false;
  let usingLo = false;

  function onError() {
    if (!usingLo && thumbLo) {
      usingLo = true;
      return;
    }
    imgFailed = true;
  }
</script>

<button class="card" on:click={() => dispatch("open")} title={entry.name}>
  <div class="thumb">
    {#if thumbHi && !imgFailed}
      <img
        class="base"
        src={usingLo ? thumbLo : thumbHi}
        alt=""
        on:error={onError}
        loading="lazy"
      />
      {#if !imgFailed}
        <img
          class="bloom"
          src={usingLo ? thumbLo : thumbHi}
          alt=""
          aria-hidden="true"
          loading="lazy"
        />
      {/if}
    {:else}
      <!-- Monochrome glass placeholder: no per-card rainbow fills, no
           shouting colour. Just a soft liquid-glass tile with the
           generator's first letter so the card still reads from a
           distance. Expensive silence > cheap colour. -->
      <div class="fallback">
        <span class="letter">{entry.name.trim().charAt(0).toUpperCase()}</span>
      </div>
    {/if}
    <div class="readability"></div>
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
    <Icon name={favourite ? "heart-filled" : "heart"} size={13} />
  </button>
</button>

<style>
  /* z-index: 0 forces the card to open its own stacking context so
     that `.meta { z-index: 2 }` inside it stays *inside* the card
     and cannot punch through the sticky Library header — which
     otherwise receives a tied z-index from the meta block bubbling
     up to the nearest real stacking context. */
  .card {
    z-index: 0;
    text-align: left;
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
    cursor: pointer;
    border-radius: 18px;
    appearance: none;
    border: 0;
    background: rgba(255, 255, 255, 0.03);
    color: var(--fg);
    box-shadow:
      0 20px 50px rgba(0, 0, 0, 0.6),
      inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    transition:
      transform 0.35s var(--spring),
      box-shadow 0.4s ease;
  }
  .card:hover {
    transform: translateY(-3px) scale(1.015);
    box-shadow:
      0 28px 60px rgba(0, 0, 0, 0.68),
      inset 0 0 0 1px rgba(255, 255, 255, 0.14);
  }
  .card:active {
    transform: translateY(0) scale(0.99);
    transition-duration: 0.12s;
  }

  .thumb {
    aspect-ratio: 16 / 10;
    position: relative;
    overflow: hidden;
    background: #0b0e13;
  }
  .thumb img,
  .thumb .fallback {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  /* Base colour-grade: +contrast, +saturate, small cool hue shift. */
  .base {
    filter: contrast(1.22) saturate(1.28) hue-rotate(-12deg);
    transition: transform 0.8s var(--spring-soft), filter 0.6s ease;
  }
  /* Bloom composite: only the brightest pixels survive threshold, get
     blurred, and screen-blend over the base. */
  .bloom {
    filter: brightness(1.6) contrast(2) saturate(1.1) blur(18px);
    mix-blend-mode: screen;
    opacity: 0.55;
    pointer-events: none;
    transition: opacity 0.4s ease;
  }
  .card:hover .base {
    transform: scale(1.05);
  }
  .card:hover .bloom {
    opacity: 0.7;
  }
  .readability {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 52%;
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0.55) 70%,
      rgba(0, 0, 0, 0.8) 100%
    );
    pointer-events: none;
  }
  /* Monochrome glass — no hue rotation, no colour. Vertical "liquid
     glass" gradient approximating the user's CSS sketch. */
  .fallback {
    background:
      linear-gradient(
        180deg,
        rgba(255, 255, 255, 0.06) 0%,
        rgba(255, 255, 255, 0.02) 45%,
        rgba(0, 0, 0, 0.18) 100%
      ),
      #1a1d24;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }
  .letter {
    font-size: 36px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.28);
    letter-spacing: -0.03em;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
  }

  .meta {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 10px;
    z-index: 2;
  }
  .name {
    font-size: 13px;
    font-weight: 600;
    color: #fff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
  }
  .cat {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.8);
    text-transform: uppercase;
    letter-spacing: 0.1em;
    margin-top: 2px;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
  }

  .fav {
    position: absolute;
    top: 8px;
    right: 8px;
    background: rgba(0, 0, 0, 0.42);
    backdrop-filter: blur(6px);
    border: 0;
    border-radius: 999px;
    width: 26px;
    height: 26px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    cursor: pointer;
    opacity: 0;
    transition:
      opacity 0.22s ease,
      background 0.22s ease,
      color 0.22s ease,
      transform 0.35s var(--spring);
    z-index: 3;
  }
  .fav:hover {
    transform: scale(1.12);
    background: rgba(0, 0, 0, 0.6);
  }
  .card:hover .fav,
  .fav.on {
    opacity: 1;
  }
  .fav.on {
    color: var(--accent-green);
  }
</style>
