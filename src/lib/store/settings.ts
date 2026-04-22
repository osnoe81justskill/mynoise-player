import { persisted } from "./persist";
import type { Lang } from "../i18n";
import type { CachePolicy } from "../audio/bufferCache";

export type Theme = "auto" | "dark" | "light";

export interface UserSettings {
  theme: Theme;
  language: Lang | "auto";
  accentHue: number; // 0..360
  glassAlpha: number; // 0.01..0.3 (maps to --glass-alpha)
  glassBlur: number; // 4..40
  reduceMotion: boolean;
  customBackground: string | null; // data URL or bundled-background id
  customLogo: string | null;
  /** When true, keep the current custom/bundled background even while a
   *  generator is playing (otherwise the player's own background wins). */
  pinBackground: boolean;
  /** Keep playing audio when the user navigates to Library or Settings.
   *  Off by default is cruel — v0.2 defaults to ON. */
  keepPlayingAcrossViews: boolean;
  /** Opt-in cinematic post-processing for the background image:
   *  contrast 1.22, saturate 1.25, hue -12°, + a blurred screen-blend
   *  bloom pass at 0.5 alpha. OFF by default — bright and punchy looks
   *  are easy to overdo. */
  bgPostProcess: boolean;
  cache: CachePolicy;
  lastGeneratorUrl: string | null;
  masterVolume: number; // 0..1
}

export const DEFAULTS: UserSettings = {
  theme: "auto",
  language: "auto",
  accentHue: 220,
  glassAlpha: 0.02,
  glassBlur: 20,
  reduceMotion: false,
  customBackground: null,
  customLogo: null,
  pinBackground: false,
  keepPlayingAcrossViews: true,
  bgPostProcess: false,
  cache: { mode: "session" },
  lastGeneratorUrl: null,
  masterVolume: 0.8,
};

export const settings = persisted<UserSettings>("mynoise.settings", DEFAULTS);

/** Apply settings that affect global CSS variables. Called from App.svelte
    whenever settings change. */
export function applySettingsToRoot(s: UserSettings): void {
  const root = document.documentElement;
  const resolvedTheme =
    s.theme === "auto"
      ? matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : s.theme;
  root.setAttribute("data-theme", resolvedTheme);
  root.style.setProperty("--glass-alpha", String(s.glassAlpha));
  root.style.setProperty("--glass-blur", `${s.glassBlur}px`);
  root.style.setProperty(
    "--accent",
    `hsl(${s.accentHue}, 100%, 72%)`,
  );
  root.style.setProperty(
    "--accent-hot",
    `hsl(${(s.accentHue + 32) % 360}, 95%, 72%)`,
  );
  if (s.reduceMotion) {
    root.style.setProperty("--spring", "ease-out");
    root.style.setProperty("--spring-fast", "ease-out");
    root.style.setProperty("--spring-soft", "ease-out");
  } else {
    root.style.removeProperty("--spring");
    root.style.removeProperty("--spring-fast");
    root.style.removeProperty("--spring-soft");
  }
}
