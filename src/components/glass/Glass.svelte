<script lang="ts">
  /** Generic Liquid Glass panel. */
  export let radius: "sm" | "md" | "lg" | "xl" | "pill" = "lg";
  export let pad: string = "16px";
  export let opacity: number | null = null;
  let cls = "glass";
</script>

<div
  class={cls}
  style:--r={`var(--r-${radius})`}
  style:border-radius={`var(--r-${radius})`}
  style:padding={pad}
  style:--glass-alpha-override={opacity !== null ? String(opacity) : ""}
>
  <slot />
</div>

<style>
  .glass {
    display: block;
    background: rgba(255, 255, 255, var(--glass-alpha-override, var(--glass-alpha)));
  }
</style>
