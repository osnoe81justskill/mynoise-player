<script lang="ts">
  export let open = false;
</script>

<div class="drawer glass" class:open>
  <slot />
</div>

<style>
  .drawer {
    position: absolute;
    top: calc(var(--titlebar-h) + 12px);
    right: 12px;
    bottom: 12px;
    width: var(--sidebar-w);
    padding: 20px;
    overflow: hidden auto;
    transform: translateX(calc(var(--sidebar-w) + 40px));
    opacity: 0;
    transition:
      transform 0.45s var(--spring),
      opacity 0.35s ease;
    z-index: 10;
    display: flex;
    flex-direction: column;
  }
  .drawer.open {
    transform: translateX(0);
    opacity: 1;
  }
</style>
