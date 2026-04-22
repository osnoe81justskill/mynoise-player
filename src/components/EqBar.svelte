<script lang="ts">
  /** One vertical Liquid-Glass slider in the 10-band rack. */
  import { createEventDispatcher } from "svelte";
  export let value = 0; // 0..1
  export let label = "";
  export let color = "#7aa7ff";
  export let index = 0;
  export let compensation = 0; // iEQ offset added visually
  /** Per-band mute. Muted bands don't play and are frozen visually
      (animator skips them upstream, but we also grey out the track). */
  export let muted = false;

  const dispatch = createEventDispatcher<{
    change: { index: number; value: number };
    mute: { index: number; muted: boolean };
  }>();

  let el: HTMLDivElement;
  let dragging = false;

  function setFromClientY(clientY: number) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const v = 1 - (clientY - rect.top) / rect.height;
    const clamped = Math.min(1, Math.max(0, v));
    dispatch("change", { index, value: clamped });
  }

  function onPointerDown(e: PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    setFromClientY(e.clientY);
  }
  function onPointerMove(e: PointerEvent) {
    if (!dragging) return;
    setFromClientY(e.clientY);
  }
  function onPointerUp(e: PointerEvent) {
    dragging = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }
  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const step = 0.02 * (e.shiftKey ? 5 : 1);
    const next = Math.min(1, Math.max(0, value - Math.sign(e.deltaY) * step));
    dispatch("change", { index, value: next });
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowUp") {
      dispatch("change", { index, value: Math.min(1, value + 0.02) });
      e.preventDefault();
    } else if (e.key === "ArrowDown") {
      dispatch("change", { index, value: Math.max(0, value - 0.02) });
      e.preventDefault();
    }
  }

  $: pct = Math.round(value * 100);
  $: effective = Math.min(1, Math.max(0, value + compensation));
</script>

<div class="bar" class:muted role="group" aria-label={label}>
  <div
    class="track glass"
    bind:this={el}
    on:pointerdown={onPointerDown}
    on:pointermove={onPointerMove}
    on:pointerup={onPointerUp}
    on:wheel={onWheel}
    tabindex="0"
    role="slider"
    aria-valuenow={pct}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-label={label}
    aria-disabled={muted}
    on:keydown={onKey}
  >
    <div
      class="fill"
      style:height={`${effective * 100}%`}
      style:--band-color={color}
    ></div>
    <div class="cap" style:bottom={`calc(${effective * 100}% - 7px)`}></div>
  </div>
  <div class="label" title={label}>{label}</div>
  <button
    type="button"
    class="mute"
    class:on={muted}
    on:click={() => dispatch('mute', { index, muted: !muted })}
    aria-label="Mute band"
    aria-pressed={muted}
    title={muted ? 'Off' : 'On'}
  >
    <span class="dot"></span>
  </button>
</div>

<style>
  .bar {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 40px;
    gap: 8px;
    user-select: none;
  }
  .track {
    position: relative;
    width: 28px;
    height: 100%;
    flex: 1 1 auto;
    cursor: pointer;
    border-radius: var(--r-pill);
    overflow: hidden;
    min-height: 120px;
    padding: 0;
    background: rgba(255, 255, 255, 0.03);
    transition: transform 0.25s var(--spring-soft);
  }
  .track:hover {
    transform: translateY(-2px);
  }
  /* Monochrome Liquid-Glass fill — no per-band rainbow. The 10 bars
     read as a single quiet instrument; position along the x-axis tells
     the user what frequency they're touching, not colour.

     NB: no CSS transition on `height` / `bottom` — the animator ticks
     at ~20Hz with its own smoothing, and a second CSS interpolation on
     top of that causes the visible edge-jitter the user reported. JS
     drives every frame directly now. */
  .fill {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.55) 0%,
      rgba(255, 255, 255, 0.22) 45%,
      rgba(255, 255, 255, 0.1) 100%
    );
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    border-radius: inherit;
    /* Promote to its own layer so sub-pixel height updates stay crisp. */
    will-change: height;
    transform: translateZ(0);
  }
  .cap {
    position: absolute;
    left: 50%;
    transform: translate(-50%, 0) translateZ(0);
    width: 12px;
    height: 12px;
    border-radius: 999px;
    background: radial-gradient(
      circle at 32% 30%,
      rgba(255, 255, 255, 0.95) 0%,
      rgba(255, 255, 255, 0.65) 55%,
      rgba(255, 255, 255, 0.3) 100%
    );
    box-shadow:
      0 2px 5px rgba(0, 0, 0, 0.4),
      inset 0 0 0 1px rgba(255, 255, 255, 0.18);
    will-change: bottom;
  }
  .label {
    font-size: 10.5px;
    color: rgba(255, 255, 255, 0.82);
    line-height: 1.1;
    text-align: center;
    height: 2.2em;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 62px;
    white-space: nowrap;
    /* Readable against any background the generator throws at us. */
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.65);
  }
  .track:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }

  .mute {
    appearance: none;
    border: 0;
    padding: 0;
    background: transparent;
    width: 22px;
    height: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    opacity: 0.55;
    transition: opacity 0.2s ease, transform 0.3s var(--spring);
  }
  .mute:hover {
    opacity: 1;
    transform: translateY(-1px);
  }
  .mute .dot {
    width: 10px;
    height: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.55);
    transition: background 0.2s ease, width 0.25s var(--spring);
  }
  .mute.on .dot {
    background: rgba(255, 255, 255, 0.18);
    width: 6px;
  }
  /* Muted band — fill collapses to a rail and cap sinks. */
  .bar.muted .fill,
  .bar.muted .cap {
    opacity: 0.22;
    filter: grayscale(1);
  }
  .bar.muted .track {
    pointer-events: none;
  }
</style>
