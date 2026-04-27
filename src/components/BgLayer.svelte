<script lang="ts">
  /**
   * Full-bleed background layer.
   *
   * In Player mode the image fills the whole viewport without any zoom
   * animation — a slowly drifting photo is distracting when the user is
   * trying to settle into the sound. We only fade the bottom strip to
   * black so the transport controls and the Liquid Glass panels have a
   * readable backdrop. The top is left untouched so the sky/landscape
   * meets the titlebar cleanly.
   *
   * In Library mode the image is blurred (via the `blur` prop) and we
   * add a light vignette to push the content forward.
   */
  export let src: string;
  export let custom: string | null = null;
  export let blur = 0;
  /** "player" — no ken-burns, bottom fade only; "library" — vignette. */
  export let bleed: "player" | "library" = "player";
  /** Opt-in cinematic treatment: contrast/saturate/hue grade + bloom
   *  pass. Off by default. Matches the Settings > Background toggle. */
  export let postProcess = false;

  $: shown = custom ?? src;
</script>

<div
  class="bg"
  class:mode-player={bleed === "player"}
  class:mode-library={bleed === "library"}
  class:post={postProcess}
  style:--bg-blur={`${blur}px`}
>
  {#if shown}
    {#key shown}
      <img class="bg-img base" src={shown} alt="" />
      {#if postProcess}
        <img class="bg-img bloom" src={shown} alt="" aria-hidden="true" />
      {/if}
    {/key}
  {/if}
  <div class="scrim"></div>
</div>

<style>
  .bg {
    position: fixed;
    inset: 0;
    z-index: -2;
    overflow: hidden;
    background: #0b0e13;
    /* Scope post-process blending (mix-blend-mode on .bloom +
       contrast/saturate/hue filters on .base) to this layer only.
       Without isolation the bloom's screen-blend would composite
       through to the player UI above and "wash out" the panels — the
       user sees the colour grade leaking onto controls instead of
       just the background photo. `isolation: isolate` creates a fresh
       stacking context so the blend is contained. */
    isolation: isolate;
  }
  .bg-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    filter: blur(var(--bg-blur, 0)) saturate(108%);
    transition: opacity 0.8s ease, filter 0.6s var(--spring-soft);
    will-change: filter;
  }
  /* Cinematic grade + bloom (opt-in via Settings > Background). */
  .bg.post .base {
    filter: blur(var(--bg-blur, 0)) contrast(1.22) saturate(1.25) hue-rotate(-12deg);
  }
  .bg.post .bloom {
    filter: blur(calc(var(--bg-blur, 0) + 22px)) brightness(1.55) contrast(2)
      saturate(1.12);
    mix-blend-mode: screen;
    opacity: 0.5;
    pointer-events: none;
  }

  .mode-player .scrim {
    position: absolute;
    inset: 0;
    /* Only a soft bottom fade — nothing on top to keep the horizon free. */
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0) 55%,
      rgba(0, 0, 0, 0.45) 85%,
      rgba(0, 0, 0, 0.78) 100%
    );
  }
  /* Library mode — only a bottom veil so cards near the floor stay
     readable. NO top darkening per user direction. */
  .mode-library .scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0) 0%,
      rgba(0, 0, 0, 0) 62%,
      rgba(0, 0, 0, 0.48) 100%
    );
  }
  [data-theme="light"] .mode-library .scrim {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0) 65%,
      rgba(255, 255, 255, 0.4) 100%
    );
  }
  [data-theme="light"] .mode-player .scrim {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0) 60%,
      rgba(255, 255, 255, 0.4) 100%
    );
  }
</style>
