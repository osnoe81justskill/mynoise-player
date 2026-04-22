<script lang="ts">
  /** One vertical Liquid-Glass slider in the 10-band rack. */
  import { createEventDispatcher } from "svelte";
  export let value = 0; // 0..1
  export let label = "";
  export let color = "#7aa7ff";
  export let index = 0;
  export let compensation = 0; // iEQ offset added visually

  const dispatch = createEventDispatcher<{ change: { index: number; value: number } }>();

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

<div class="bar" role="group" aria-label={label}>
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
     the user what frequency they're touching, not colour. */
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
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.4),
      inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    transition: height 0.12s ease-out;
    border-radius: inherit;
  }
  .cap {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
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
    transition: bottom 0.12s ease-out;
  }
  .label {
    font-size: 10.5px;
    color: var(--fg-dim);
    line-height: 1.1;
    text-align: center;
    height: 2.2em;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 62px;
    white-space: nowrap;
  }
  .track:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }
</style>
