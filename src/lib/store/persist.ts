/**
 * Persisting stores — light wrapper around Svelte writable + localStorage.
 * In Tauri the WebView provides a full localStorage API and the data is
 * written to the per-user AppData directory, so this is enough for our
 * settings/favourites/presets persistence.
 */

import { writable, type Writable } from "svelte/store";

export function persisted<T>(key: string, initial: T): Writable<T> {
  let current = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) current = JSON.parse(raw) as T;
  } catch {
    /* storage may be unavailable (SSR/tests) */
  }
  const store = writable<T>(current);
  store.subscribe((v) => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* quota/SSR */
    }
  });
  return store;
}
