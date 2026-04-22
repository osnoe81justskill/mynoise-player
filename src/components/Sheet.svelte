<script lang="ts">
  /**
   * Universal draggable sheet.
   *
   *   <Sheet open={isOpen} side="right" width={320} on:close>
   *     ... panel content ...
   *   </Sheet>
   *
   * – The sheet is anchored on `side` (top / right / bottom / left).
   * – The user can grab the `.grip` handle (or the sheet body) and drag
   *   toward the origin side. Releasing past the dismiss threshold
   *   animates the sheet off-screen and fires `close`.
   * – Releasing below the threshold springs back to the open position.
   * – Tapping the scrim closes the sheet.
   * – Escape closes the sheet.
   *
   * The position is driven by a Svelte `spring()` store so the motion
   * matches Apple's kinaesthetic snap (stiffness 0.22, damping 0.82).
   */
  import { spring, type Spring } from "svelte/motion";
  import { createEventDispatcher, onMount } from "svelte";

  type Side = "left" | "right" | "top" | "bottom";

  export let open = false;
  export let side: Side = "right";
  /** Primary dimension for left/right (width) or top/bottom (height), in px. */
  export let size = 320;
  /** Show a translucent scrim behind the sheet. */
  export let scrim = true;
  /** Dismiss threshold as a fraction of `size`. 0.45 = move 45% toward
   *  the origin to commit the dismissal. */
  export let dismissFraction = 0.45;
  /** Dismiss velocity threshold in px/ms (≥ means flick). */
  export let dismissVelocity = 0.6;

  const dispatch = createEventDispatcher<{ close: void }>();

  /** 0 → fully open, 1 → fully dismissed (off-screen). */
  const progress: Spring<number> = spring(1, { stiffness: 0.22, damping: 0.82 });

  let dragging = false;
  let pointerId: number | null = null;
  let start = 0;
  let startVal = 0;
  let lastT = 0;
  let lastX = 0;
  let velocity = 0;

  $: if (open) progress.set(0);
  $: if (!open) progress.set(1);

  function axisDelta(dx: number, dy: number): number {
    // Positive delta = moving toward origin (dismissing).
    switch (side) {
      case "right":
        return dx;
      case "left":
        return -dx;
      case "bottom":
        return dy;
      case "top":
        return -dy;
    }
  }

  function onPointerDown(e: PointerEvent) {
    if ((e.target as HTMLElement).closest("[data-no-drag]")) return;
    if (!open) return;
    dragging = true;
    pointerId = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start = side === "top" || side === "bottom" ? e.clientY : e.clientX;
    startVal = $progress;
    lastT = performance.now();
    lastX = start;
  }

  function onPointerMove(e: PointerEvent) {
    if (!dragging || e.pointerId !== pointerId) return;
    const cur = side === "top" || side === "bottom" ? e.clientY : e.clientX;
    const delta = axisDelta(cur - start, cur - start);
    const raw = startVal + Math.max(0, delta) / size;
    progress.set(Math.max(0, Math.min(1.1, raw)), { hard: true });
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    velocity = (cur - lastX) / dt;
    lastT = now;
    lastX = cur;
  }

  function onPointerUp(e: PointerEvent) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* empty */
    }
    pointerId = null;

    const p = $progress;
    const flick = (() => {
      switch (side) {
        case "right":
          return velocity > dismissVelocity;
        case "left":
          return velocity < -dismissVelocity;
        case "bottom":
          return velocity > dismissVelocity;
        case "top":
          return velocity < -dismissVelocity;
      }
    })();

    if (p > dismissFraction || flick) {
      progress.set(1).then(() => dispatch("close"));
    } else {
      progress.set(0);
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      dispatch("close");
    }
  }

  onMount(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  $: translate = (() => {
    const p = $progress;
    switch (side) {
      case "right":
        return `translateX(${p * size + (p > 0 ? 24 : 0)}px)`;
      case "left":
        return `translateX(-${p * size + (p > 0 ? 24 : 0)}px)`;
      case "bottom":
        return `translateY(${p * size + (p > 0 ? 24 : 0)}px)`;
      case "top":
        return `translateY(-${p * size + (p > 0 ? 24 : 0)}px)`;
    }
  })();

  $: scrimAlpha = (1 - $progress) * 0.35;
</script>

{#if open || $progress < 1}
  <div class="layer">
    {#if scrim}
      <button
        type="button"
        class="scrim"
        style:background="rgba(0,0,0,{scrimAlpha})"
        on:click={() => dispatch("close")}
        aria-label="Закрыть"
      ></button>
    {/if}

    <section
      class="sheet glass"
      class:side-left={side === "left"}
      class:side-right={side === "right"}
      class:side-top={side === "top"}
      class:side-bottom={side === "bottom"}
      style:--size="{size}px"
      style:transform={translate}
      on:pointerdown={onPointerDown}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
      role="dialog"
      aria-modal="true"
    >
      <!-- Grip on the origin edge. User can grab it to drag the sheet
           toward where it came from. -->
      <div class="handle" class:horizontal={side === "top" || side === "bottom"}>
        <span class="grip" class:horizontal={side === "top" || side === "bottom"}>
          <i></i><i></i><i></i>
        </span>
      </div>

      <div class="body" data-no-drag>
        <slot />
      </div>

      <button
        class="close"
        type="button"
        on:click={() => dispatch("close")}
        aria-label="Закрыть"
        data-no-drag
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M6 6 18 18 M18 6 6 18" />
        </svg>
      </button>
    </section>
  </div>
{/if}

<style>
  .layer {
    position: absolute;
    inset: 0;
    z-index: 120;
    pointer-events: none;
  }
  .scrim {
    position: absolute;
    inset: 0;
    appearance: none;
    border: 0;
    cursor: pointer;
    pointer-events: auto;
    transition: background 0.22s var(--spring-soft);
  }
  .sheet {
    position: absolute;
    pointer-events: auto;
    padding: 14px 14px 14px 14px;
    display: flex;
    gap: 8px;
    color: var(--fg);
    will-change: transform;
    max-width: calc(100vw - 16px);
    max-height: calc(100vh - var(--titlebar-h) - 16px);
  }
  .sheet.side-right {
    top: calc(var(--titlebar-h) + 8px);
    bottom: 8px;
    right: 8px;
    width: var(--size);
    border-radius: var(--r-lg);
    flex-direction: row;
  }
  .sheet.side-left {
    top: calc(var(--titlebar-h) + 8px);
    bottom: 8px;
    left: 8px;
    width: var(--size);
    border-radius: var(--r-lg);
    flex-direction: row-reverse;
  }
  /* Bottom-sheet: handle lives at the *top* of the panel so the user
     can grab it and throw the sheet back down the way it came from. */
  .sheet.side-bottom {
    left: 8px;
    right: 8px;
    bottom: 8px;
    height: var(--size);
    border-radius: var(--r-lg);
    flex-direction: column;
  }
  /* Top-sheet mirrors that — handle at the bottom, throw it up. */
  .sheet.side-top {
    left: 8px;
    right: 8px;
    top: calc(var(--titlebar-h) + 8px);
    height: var(--size);
    border-radius: var(--r-lg);
    flex-direction: column-reverse;
  }

  .handle {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: grab;
    padding: 4px;
    touch-action: none;
  }
  .handle.horizontal {
    width: 100%;
    height: 22px;
  }
  .handle:not(.horizontal) {
    width: 22px;
    height: 100%;
  }
  .handle:active {
    cursor: grabbing;
  }
  .grip {
    display: flex;
    gap: 4px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    opacity: 0.55;
    transition: opacity 0.25s var(--spring-soft), transform 0.25s var(--spring);
  }
  .grip.horizontal {
    flex-direction: row;
  }
  /* Subtle Liquid-Glass grip — no glow, just a soft monochrome mark to
     signal "you can grab me and throw me back". */
  .grip i {
    width: 3.5px;
    height: 3.5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.55);
  }
  .handle:hover .grip {
    opacity: 0.85;
  }

  .body {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: auto;
    padding: 4px 2px;
  }

  .close {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    border: 0;
    color: var(--fg-dim);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s ease, color 0.2s ease, transform 0.25s var(--spring);
  }
  .close:hover {
    background: rgba(255, 255, 255, 0.16);
    color: var(--fg);
    transform: scale(1.06);
  }
  .sheet.side-left .close {
    right: auto;
    left: 10px;
  }
  .sheet.side-bottom .close {
    top: 8px;
    right: 10px;
  }
  .sheet.side-top .close {
    top: auto;
    bottom: 8px;
    right: 10px;
  }
</style>
