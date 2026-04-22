/**
 * Persisting stores — light wrapper around Svelte writable + localStorage.
 * In Tauri the WebView provides a full localStorage API and the data is
 * written to the per-user AppData directory, so this is enough for our
 * settings/favourites/presets persistence.
 */

import { writable, type Writable } from "svelte/store";

function isPlainObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/** Shallow-merge stored state over defaults so new fields added in a later
 *  version fall back to the default value instead of being `undefined`.
 *  Nested objects are merged one level deep; everything else is replaced
 *  wholesale. */
function mergeWithDefaults<T>(defaults: T, saved: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(saved)) {
    return (saved ?? defaults) as T;
  }
  const out: Record<string, unknown> = { ...defaults };
  for (const key of Object.keys(saved)) {
    const dv = (defaults as Record<string, unknown>)[key];
    const sv = saved[key];
    if (isPlainObject(dv) && isPlainObject(sv)) {
      out[key] = { ...dv, ...sv };
    } else if (sv !== undefined) {
      out[key] = sv;
    }
  }
  return out as T;
}

export function persisted<T>(key: string, initial: T): Writable<T> {
  let current = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const saved = JSON.parse(raw);
      current = mergeWithDefaults(initial, saved);
    }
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
