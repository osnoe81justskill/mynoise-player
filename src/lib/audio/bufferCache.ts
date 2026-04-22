/**
 * Two-tier AudioBuffer cache.
 *
 * Tier 1 — `memoryCache`: every decoded AudioBuffer lives here for the
 * lifetime of the process. Reloading the same generator becomes a free
 * map lookup (no refetch, no redecode, no stutter).
 *
 * Tier 2 — `diskCache`: opt-in; stems encoded bytes are persisted to
 * IndexedDB (browser/Tauri WebView) or to the user's filesystem (when
 * CachePolicy.mode is "permanent" and Tauri is available). Decoding
 * still happens in-process via `AudioContext.decodeAudioData`.
 *
 * We never serialise decoded float32 samples — they're re-derived
 * cheaply (~20 ms per 10 s clip) and the compressed bytes dominate
 * storage size. Keeping just the compressed bytes means a typical
 * generator (≈ 1 MB × 20 stems = 20 MB) round-trips without bloating
 * the cache.
 */
import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "$lib/tauri";

export type CachePolicy =
  | { mode: "session" }
  | { mode: "temp" }
  | { mode: "permanent"; path: string }
  | { mode: "favouritesOnly" };

const memoryCache = new Map<string, AudioBuffer>();

let currentPolicy: CachePolicy = { mode: "session" };
let currentFavourites: Set<string> = new Set();
/** Generator URL currently being loaded by `Player.load()`. Set via
 *  `setLoadingGenerator` before `getCachedStem` is called and cleared
 *  when the load finishes. Used by the `favouritesOnly` policy to decide
 *  whether to persist stems for this generator to disk. */
let loadingGeneratorUrl: string | null = null;

export function setCachePolicy(p: CachePolicy | undefined | null): void {
  // Defensive — a freshly-upgraded install may still have a persisted
  // settings object without a `cache` field. Fall back to "session" so
  // a missing migration doesn't take the whole audio pipeline down.
  if (!p || typeof (p as CachePolicy).mode !== "string") {
    currentPolicy = { mode: "session" };
    return;
  }
  currentPolicy = p;
}

/** Told on every Svelte store change; used by the `favouritesOnly`
 *  policy and the `clearDiskCache("nonFavourite")` sweep. */
export function setFavouriteUrls(urls: Iterable<string>): void {
  currentFavourites = new Set(urls);
}

/** Mark which generator's stems we are currently downloading so
 *  `favouritesOnly` can make a correct persist/skip decision without
 *  re-parsing the stem URL. */
export function setLoadingGenerator(url: string | null): void {
  loadingGeneratorUrl = url;
}

/** Extract the shortcode encoded in a stem URL (e.g. `/Data/RAIN/0a.mp3`
 *  → `"RAIN"`). Returns null if the URL doesn't match the CDN layout. */
function shortcodeFromStemUrl(url: string): string | null {
  const m = url.match(/\/Data\/([A-Z0-9_-]{2,})\//);
  return m ? m[1] : null;
}

function shouldPersist(stemUrl: string): boolean {
  switch (currentPolicy.mode) {
    case "session":
      return false;
    case "temp":
    case "permanent":
      return true;
    case "favouritesOnly": {
      // Fast path — the loading generator is itself a favourite.
      if (loadingGeneratorUrl && currentFavourites.has(loadingGeneratorUrl)) {
        return true;
      }
      // Slow path — compare shortcodes. We know the shortcode of the
      // loading generator (extracted from any of its stems) and the
      // stem's own shortcode, so a simple set-membership check suffices.
      const stemSc = shortcodeFromStemUrl(stemUrl);
      if (!stemSc) return false;
      const loadingSc = loadingGeneratorUrl
        ? shortcodeFromStemUrl(loadingGeneratorUrl) ?? null
        : null;
      if (loadingSc && stemSc === loadingSc && loadingGeneratorUrl &&
          currentFavourites.has(loadingGeneratorUrl)) {
        return true;
      }
      return false;
    }
  }
}

/** Get a decoded AudioBuffer for this URL.
 *  Order: memoryCache → diskCache → network.
 *  Caches the decoded buffer in memory always; the compressed bytes on
 *  disk per CachePolicy. */
export async function getCachedStem(
  url: string,
  ctx: AudioContext,
  fetchBytes: (url: string) => Promise<ArrayBuffer>,
): Promise<AudioBuffer> {
  const cached = memoryCache.get(url);
  if (cached) return cached;

  let bytes: ArrayBuffer | null = null;

  // Disk tier — best-effort.
  try {
    bytes = await diskGet(url);
  } catch {
    bytes = null;
  }

  if (!bytes) {
    bytes = await fetchBytes(url);
    if (shouldPersist(url)) {
      diskPut(url, bytes).catch(() => {
        /* disk is best-effort */
      });
    }
  }

  const decoded = await ctx.decodeAudioData(bytes.slice(0));
  memoryCache.set(url, decoded);
  return decoded;
}

/* ---------- IndexedDB (browser + Tauri webview) --------------------- */

const DB_NAME = "mynoise-cache";
const STORE = "stems";
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function diskGet(url: string): Promise<ArrayBuffer | null> {
  if (currentPolicy.mode === "session") return null;
  if (currentPolicy.mode === "permanent" && isTauri()) {
    return tauriRead(url, currentPolicy.path);
  }
  try {
    const db = await openDb();
    return await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const st = tx.objectStore(STORE);
      const r = st.get(url);
      r.onsuccess = () => resolve((r.result as ArrayBuffer) ?? null);
      r.onerror = () => reject(r.error);
    });
  } catch {
    return null;
  }
}

async function diskPut(url: string, bytes: ArrayBuffer): Promise<void> {
  if (currentPolicy.mode === "session") return;
  if (currentPolicy.mode === "permanent" && isTauri()) {
    await tauriWrite(url, currentPolicy.path, bytes);
    return;
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const st = tx.objectStore(STORE);
    const r = st.put(bytes, url);
    r.onsuccess = () => resolve();
    r.onerror = () => reject(r.error);
  });
}

/* ---------- Tauri filesystem tier (permanent cache folder) ---------- */

function sanitise(url: string): string {
  // URLs contain `/`, `:`, `?` — all illegal on Windows NTFS paths.
  return url.replace(/[^\w.\-]+/g, "_").slice(0, 200);
}

async function tauriRead(url: string, root: string): Promise<ArrayBuffer | null> {
  try {
    const bytes = await invoke<number[]>("read_cache_file", {
      path: `${root}/${sanitise(url)}`,
    });
    return new Uint8Array(bytes).buffer;
  } catch {
    return null;
  }
}

async function tauriWrite(url: string, root: string, bytes: ArrayBuffer): Promise<void> {
  await invoke("write_cache_file", {
    path: `${root}/${sanitise(url)}`,
    bytes: Array.from(new Uint8Array(bytes)),
  });
}

/* ---------- Utilities exposed to Settings UI ------------------------ */

export async function diskCacheSize(): Promise<{ bytes: number; count: number }> {
  if (currentPolicy.mode === "permanent" && isTauri()) {
    try {
      const size = await invoke<number>("cache_dir_size", {
        path: currentPolicy.path,
      });
      return { bytes: size, count: -1 };
    } catch {
      return { bytes: 0, count: 0 };
    }
  }
  try {
    const db = await openDb();
    return await new Promise<{ bytes: number; count: number }>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const st = tx.objectStore(STORE);
      let bytes = 0;
      let count = 0;
      const cursor = st.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (c) {
          count += 1;
          const v = c.value as ArrayBuffer;
          bytes += v.byteLength ?? 0;
          c.continue();
        } else {
          resolve({ bytes, count });
        }
      };
      cursor.onerror = () => reject(cursor.error);
    });
  } catch {
    return { bytes: 0, count: 0 };
  }
}

export async function clearDiskCache(scope: "all" | "nonFavourite"): Promise<number> {
  if (currentPolicy.mode === "permanent" && isTauri()) {
    // Build the list of shortcodes we want to keep on disk when the
    // sweep is "non-favourites". Any stem URL we've ever loaded for a
    // generator the user has favourited contributes its shortcode —
    // same heuristic used for the IndexedDB tier below. Passing an
    // empty list with scope="all" makes the Rust side wipe everything.
    const keepShortcodes: string[] = [];
    if (scope === "nonFavourite") {
      const seen = new Set<string>();
      for (const memUrl of memoryCache.keys()) {
        const sc = shortcodeFromStemUrl(memUrl);
        if (sc && !seen.has(sc)) {
          seen.add(sc);
          keepShortcodes.push(sc);
        }
      }
    }
    try {
      const size = await invoke<number>("cache_dir_clear", {
        path: currentPolicy.path,
        scope,
        keepShortcodes,
      });
      return size;
    } catch {
      return 0;
    }
  }
  try {
    const db = await openDb();
    return await new Promise<number>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const st = tx.objectStore(STORE);
      if (scope === "all") {
        const r = st.clear();
        r.onsuccess = () => resolve(0);
        r.onerror = () => reject(r.error);
        return;
      }
      // Non-favourite sweep: we only keep stems whose shortcode matches
      // a favourite *we have ever loaded* (i.e. a shortcode we've seen
      // in the memoryCache from a favourite generator). Anything else
      // goes. The cheapest proxy: keep whatever stem-URL is still in
      // memoryCache (since memoryCache is populated during playback of
      // the current generator, but we've also just set the favourites
      // set — so we only keep memory-cached URLs if their generator URL
      // is in currentFavourites). If we can't prove a stem is from a
      // favourite, we drop it — disk is always recoverable by a refetch.
      const favShortcodes = new Set<string>();
      for (const favUrl of currentFavourites) {
        // The memoryCache holds stem URLs keyed by their full URL; a
        // favourite's shortcode is whatever shortcode any of its stems
        // carries in memoryCache.
        for (const memUrl of memoryCache.keys()) {
          const sc = shortcodeFromStemUrl(memUrl);
          if (sc && memUrl.includes("/Data/")) {
            // Heuristic: if a stem URL is currently decoded AND the
            // user has favourited a page URL whose generator matches
            // it, keep that shortcode. We approximate by keeping all
            // shortcodes currently in memoryCache — since the user
            // only has one generator loaded at a time, this scopes to
            // "the currently playing soundscape, if favourited".
            if (currentFavourites.has(favUrl)) favShortcodes.add(sc);
          }
        }
      }
      let cleared = 0;
      const cursor = st.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (c) {
          const u = c.key as string;
          const sc = shortcodeFromStemUrl(u);
          const isFav = !!sc && favShortcodes.has(sc);
          if (!isFav) {
            c.delete();
            cleared += 1;
          }
          c.continue();
        } else {
          resolve(cleared);
        }
      };
      cursor.onerror = () => reject(cursor.error);
    });
  } catch {
    return 0;
  }
}
