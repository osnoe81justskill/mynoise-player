/**
 * myNoise-compatible Save-to-URL. We build/parse the `?l=...&a=...` style
 * URL so that users can share their settings both with the app and with the
 * website itself.
 */

import type { GeneratorMeta } from "./mynoise/parser";

export interface SharedState {
  pageUrl: string;
  values: number[];
  tapeSpeed?: number;
  animation?: { enabled: boolean; mode?: string; speed?: number };
}

export function encodeLevels(values: number[]): string {
  return values
    .map((v) => {
      const pct = Math.round(clamp(v, 0, 1) * 100);
      return String(Math.min(99, pct)).padStart(2, "0");
    })
    .join("");
}

export function buildShareUrl(
  meta: GeneratorMeta,
  s: Omit<SharedState, "pageUrl">,
): string {
  const u = new URL(meta.url);
  u.searchParams.set("l", encodeLevels(s.values));
  if (s.tapeSpeed && s.tapeSpeed !== 1) {
    u.searchParams.set("a", String(s.tapeSpeed));
  }
  if (s.animation?.enabled) {
    u.searchParams.set("a", String(s.animation.speed ?? 1));
    if (s.animation.mode) u.searchParams.set("am", s.animation.mode.charAt(0));
  }
  return u.toString();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
