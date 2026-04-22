/**
 * Tauri bridge helpers. When running inside Tauri we use the Rust commands
 * `fetch_page` / `fetch_audio`, which adds a desktop User-Agent and avoids
 * any WebView CORS/redirect surprises. In a plain browser (dev / tests)
 * we fall back to window.fetch, which still works because mynoise.net
 * serves audio with `Access-Control-Allow-Origin: *`.
 */

import { invoke } from "@tauri-apps/api/core";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Rewrite public mynoise URLs to local Vite dev proxies (see vite.config.ts).
    A no-op inside Tauri since the Rust commands bypass CORS entirely. */
function toDevProxy(url: string): string {
  if (isTauri() || typeof window === "undefined") return url;
  if (window.location.port !== "1420") return url;
  return url
    .replace(/^https?:\/\/mynoise\.net\/Data\//, "/mn-img/Data/")
    .replace(/^https?:\/\/mynoise\.net\//, "/mn-html/")
    .replace(/^https?:\/\/mynoise\.world\//, "/mn-cdn/");
}

export async function fetchPage(url: string): Promise<string> {
  if (isTauri()) {
    const res = await invoke<{ ok: boolean; status: number; body: string }>(
      "fetch_page",
      { url },
    );
    if (!res.ok) throw new Error(`fetch_page ${res.status}`);
    return res.body;
  }
  const r = await fetch(toDevProxy(url));
  if (!r.ok) throw new Error(`fetch ${r.status}`);
  return r.text();
}

export async function fetchBytes(url: string): Promise<ArrayBuffer> {
  if (isTauri()) {
    const bytes = await invoke<number[]>("fetch_audio", { url });
    return new Uint8Array(bytes).buffer;
  }
  const r = await fetch(toDevProxy(url));
  if (!r.ok) throw new Error(`fetch ${r.status}`);
  return r.arrayBuffer();
}
