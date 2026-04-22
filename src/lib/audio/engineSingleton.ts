/**
 * Process-wide NoiseEngine singleton.
 *
 * The engine holds an AudioContext and a live graph of sources; tearing
 * it down whenever the user navigates to Library or Settings would cause
 * the familiar "music stopped when I opened a menu" frustration. We
 * instead create the engine lazily on first play and keep it alive for
 * the lifetime of the window. Loaded generator bytes are deduplicated
 * by URL in `bufferCache`, so revisiting a recently-played generator is
 * instant and silent.
 */
import { NoiseEngine } from "./engine";
import { fetchBytes } from "$lib/tauri";
import { getCachedStem } from "./bufferCache";

let engine: NoiseEngine | null = null;
let currentUrl: string | null = null;

export function getEngine(): NoiseEngine {
  if (!engine) {
    engine = new NoiseEngine({
      fetchBytes: (url) => fetchBytes(url),
      loadAudioBuffer: (url, ctx) => getCachedStem(url, ctx, fetchBytes),
    });
  }
  return engine;
}

/** Remember which generator's stems are decoded into the engine. */
export function getCurrentGeneratorUrl(): string | null {
  return currentUrl;
}

export function setCurrentGeneratorUrl(url: string | null): void {
  currentUrl = url;
}

/** Used only by dev-HMR; don't call from production code. */
export function destroyEngine(): void {
  engine?.destroy();
  engine = null;
  currentUrl = null;
}
