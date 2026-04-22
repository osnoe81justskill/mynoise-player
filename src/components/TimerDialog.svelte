<script lang="ts">
  import { t } from "$lib/i18n";
  import { createEventDispatcher } from "svelte";
  export let open = false;
  let minutes = 30;
  let fade = 60;
  const dispatch = createEventDispatcher<{ start: { minutes: number; fade: number }; cancel: void }>();
</script>

{#if open}
  <div class="backdrop fade-in-up" on:click={() => dispatch("cancel")}>
    <div class="dialog glass" on:click|stopPropagation>
      <h3>{$t("timer.title")}</h3>
      <label>
        {$t("timer.minutes")}
        <input type="number" min="1" max="720" bind:value={minutes} />
      </label>
      <label>
        {$t("timer.fade")}
        <input type="number" min="5" max="600" bind:value={fade} />
      </label>
      <div class="actions">
        <button class="btn" on:click={() => dispatch("cancel")}>{$t("timer.cancel")}</button>
        <button
          class="btn primary"
          on:click={() => dispatch("start", { minutes, fade })}
        >{$t("timer.start")}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(10px);
    display: grid;
    place-items: center;
    z-index: 300;
  }
  .dialog {
    width: min(380px, 92vw);
    padding: 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    animation: fade-in-up 0.4s var(--spring) both;
  }
  h3 {
    margin: 0;
    font-size: 15px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: var(--fg-dim);
  }
  input {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    padding: 8px 10px;
    border-radius: var(--r-sm);
    font-size: 13px;
  }
  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }
  .btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--fg);
    padding: 8px 14px;
    border-radius: var(--r-pill);
    cursor: pointer;
  }
  .btn.primary {
    background: color-mix(in oklab, var(--accent) 40%, transparent);
    border-color: color-mix(in oklab, var(--accent) 60%, transparent);
  }
</style>
