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

  $: shown = custom ?? src;
</script>

<div class="bg" class:mode-player={bleed === "player"} class:mode-library={bleed === "library"} style:--bg-blur={`${blur}px`}>
  {#if shown}
    {#key shown}
      <img class="bg-img" src={shown} alt="" />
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
  .mode-library .scrim {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(
        150% 100% at 50% 0%,
        rgba(0, 0, 0, 0) 0%,
        rgba(0, 0, 0, 0.35) 60%,
        rgba(0, 0, 0, 0.72) 100%
      ),
      linear-gradient(
        180deg,
        rgba(0, 0, 0, 0.15) 0%,
        rgba(0, 0, 0, 0) 30%,
        rgba(0, 0, 0, 0) 65%,
        rgba(0, 0, 0, 0.55) 100%
      );
  }
  [data-theme="light"] .mode-library .scrim {
    background:
      radial-gradient(
        150% 100% at 50% 0%,
        rgba(255, 255, 255, 0.05) 0%,
        rgba(255, 255, 255, 0.15) 60%,
        rgba(255, 255, 255, 0.45) 100%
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
