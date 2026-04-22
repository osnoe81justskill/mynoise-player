<script lang="ts">
  /** Background image layer with a smooth Ken-Burns drift and a soft
      vignette on top so foreground glass always has enough contrast. */
  export let src: string;
  export let custom: string | null = null;
  export let blur = 0;

  $: shown = custom ?? src;
</script>

<div class="bg" style:--bg-blur={`${blur}px`}>
  {#key shown}
    <img class="bg-img" src={shown} alt="" />
  {/key}
  <div class="vignette"></div>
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
    inset: -5%;
    width: 110%;
    height: 110%;
    object-fit: cover;
    filter: blur(var(--bg-blur, 0)) saturate(108%);
    animation: drift 80s var(--spring-soft) both infinite alternate;
    transition: opacity 0.8s ease;
    will-change: transform;
  }
  @keyframes drift {
    from {
      transform: scale(1.02) translate3d(-1%, -1%, 0);
    }
    to {
      transform: scale(1.08) translate3d(1.2%, 1.4%, 0);
    }
  }
  .vignette {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(
        150% 90% at 50% 0%,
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
  [data-theme="light"] .vignette {
    background:
      radial-gradient(
        150% 90% at 50% 0%,
        rgba(255, 255, 255, 0.05) 0%,
        rgba(255, 255, 255, 0.15) 60%,
        rgba(255, 255, 255, 0.45) 100%
      );
  }
</style>
