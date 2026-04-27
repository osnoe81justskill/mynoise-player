<script lang="ts">
  export let active = false;
  export let size: "xs" | "sm" | "md" | "lg" | "xl" = "md";
  export let title: string = "";
  export let disabled = false;
  export let ariaLabel: string = "";
</script>

<button
  class="gbtn"
  class:xs={size === "xs"}
  class:lg={size === "lg"}
  class:xl={size === "xl"}
  class:sm={size === "sm"}
  data-active={active ? "true" : "false"}
  {title}
  {disabled}
  aria-label={ariaLabel || title}
  on:click
  on:wheel
  on:pointerdown
  on:pointerup
>
  <slot />
</button>

<style>
  .xs {
    --gbtn-size: 22px;
  }
  .sm {
    --gbtn-size: 34px;
  }
</style>
