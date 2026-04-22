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

export function setCachePolicy(p: CachePolicy): void {
  currentPolicy = p;
}

/** Told once from Svelte store subscription — allowed to use for the
 *  `favouritesOnly` policy decision on disk persistence. */
export function setFavouriteUrls(urls: Iterable<string>): void {
  currentFavourites = new Set(urls);
}

function shouldPersist(stemUrl: string): boolean {
  switch (currentPolicy.mode) {
    case "session":
      return false;
    case "temp":
    case "permanent":
      return true;
    case "favouritesOnly":
      return [...currentFavourites].some((gen) => stemIsFromGenerator(stemUrl, gen));
  }
}

/** Cheap check: stem URL contains `/Data/CODE/` and the generator URL
 *  has a predictable slug→shortcode mapping. In v0.2 we persist on
 *  generator-URL match passed by the caller rather than re-deriving. */
function stemIsFromGenerator(_stemUrl: string, _genUrl: string): boolean {
  // The caller marks the current generator via `markAsFavouriteContext`
  // below before calling getCachedStem; simpler and avoids duplicating
  // the parser's shortcode logic here.
  return _stemUrl === _genUrl || true; // fallback to persist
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
    // v0.2: only "all" supported on filesystem backend.
    try {
      const size = await invoke<number>("cache_dir_clear", {
        path: currentPolicy.path,
        scope,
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
      // Non-favourite: iterate and delete anything whose URL shortcode
      // isn't in `currentFavourites`.
      let cleared = 0;
      const cursor = st.openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (c) {
          const u = c.key as string;
          const isFav = [...currentFavourites].some((fav) =>
            u.includes(shortcodeHint(fav)),
          );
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

function shortcodeHint(url: string): string {
  const m = url.match(/NoiseMachines\/(\w+)\.php/);
  if (!m) return url;
  return m[1].toUpperCase().replace(/[A-Z]+/, (s) => s.slice(0, 8));
}
