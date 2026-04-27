<script lang="ts">
  /** Tiny inline-SVG icon set — no external font dependency, no bundler pain. */
  export let name:
    | "play"
    | "pause"
    | "reset"
    | "volume-up"
    | "volume-down"
    | "volume-mute"
    | "sliders"
    | "bell"
    | "timer"
    | "settings"
    | "library"
    | "mini"
    | "close"
    | "minimize"
    | "maximize"
    | "heart"
    | "heart-filled"
    | "search"
    | "arrow-left"
    | "chevron-down"
    | "chevron-up"
    | "arrows-fit"
    | "link"
    | "check"
    | "plus"
    | "upload"
    | "stereo"
    | "tape"
    | "eq"
    | "save";
  export let size = 20;
  export let strokeWidth = 2;
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  class="icon"
  aria-hidden="true"
>
  {#if name === "play"}
    <polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none" />
  {:else if name === "pause"}
    <rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none" rx="1" />
    <rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none" rx="1" />
  {:else if name === "reset"}
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <polyline points="3 4 3 10 9 10" />
  {:else if name === "volume-up"}
    <polygon points="3 10 8 10 13 5 13 19 8 14 3 14" />
    <path d="M17 8a5 5 0 0 1 0 8" />
    <path d="M20 5a9 9 0 0 1 0 14" />
  {:else if name === "volume-down"}
    <polygon points="3 10 8 10 13 5 13 19 8 14 3 14" />
    <path d="M17 8a5 5 0 0 1 0 8" />
  {:else if name === "volume-mute"}
    <polygon points="3 10 8 10 13 5 13 19 8 14 3 14" />
    <line x1="17" y1="9" x2="22" y2="14" />
    <line x1="22" y1="9" x2="17" y2="14" />
  {:else if name === "sliders"}
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <circle cx="4" cy="12" r="2" />
    <circle cx="12" cy="10" r="2" />
    <circle cx="20" cy="14" r="2" />
  {:else if name === "bell"}
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10 21a2 2 0 0 0 4 0" />
  {:else if name === "timer"}
    <circle cx="12" cy="13" r="8" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="13" x2="15" y2="15" />
    <line x1="9" y1="3" x2="15" y2="3" />
  {:else if name === "settings"}
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.82-.33 1.7 1.7 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .33-1.82 1.7 1.7 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.82.33H9a1.7 1.7 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.33 1.82V9a1.7 1.7 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z" />
  {:else if name === "library"}
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  {:else if name === "mini"}
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <rect x="13" y="11" width="5" height="3" rx="0.5" fill="currentColor" stroke="none" />
  {:else if name === "close"}
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  {:else if name === "minimize"}
    <line x1="5" y1="18" x2="19" y2="18" />
  {:else if name === "maximize"}
    <rect x="4" y="4" width="16" height="16" rx="2" />
  {:else if name === "heart"}
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1 7.8 7.8 7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
  {:else if name === "heart-filled"}
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1 7.8 7.8 7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" fill="currentColor" />
  {:else if name === "search"}
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  {:else if name === "arrow-left"}
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  {:else if name === "chevron-down"}
    <polyline points="6 9 12 15 18 9" />
  {:else if name === "chevron-up"}
    <polyline points="6 15 12 9 18 15" />
  {:else if name === "arrows-fit"}
    <!-- Four-corner arrows pointing inward — communicates "fit window
         to a tidy size on the screen". Used by the Titlebar fit
         button and aria-labelled with the "fit window" string. -->
    <path d="M3 9V3h6" />
    <path d="M21 9V3h-6" />
    <path d="M3 15v6h6" />
    <path d="M21 15v6h-6" />
  {:else if name === "link"}
    <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
    <path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
  {:else if name === "check"}
    <polyline points="20 6 9 17 4 12" />
  {:else if name === "plus"}
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  {:else if name === "upload"}
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  {:else if name === "stereo"}
    <circle cx="7" cy="12" r="3" />
    <circle cx="17" cy="12" r="3" />
  {:else if name === "tape"}
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <circle cx="9" cy="12" r="2" />
    <circle cx="15" cy="12" r="2" />
  {:else if name === "eq"}
    <line x1="7" y1="4" x2="7" y2="20" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="17" y1="4" x2="17" y2="20" />
  {:else if name === "save"}
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  {/if}
</svg>

<style>
  .icon {
    display: block;
  }
</style>
