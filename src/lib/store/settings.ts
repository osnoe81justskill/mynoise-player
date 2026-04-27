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
  /** 100..220. Maps to --glass-saturation on :root. Higher values
   *  push the backdrop's colour through the frost more vividly. */
  glassSaturation: number;
  /** 0..28px. Maps to --r-window — the app's outer corner radius. */
  windowRadius: number;
  /** 0..0.6. Maps to --glass-border alpha — hairline around glass
   *  surfaces. 0 removes the rim entirely. */
  glassBorderAlpha: number;
  /** How adaptive icon buttons render:
   *   "auto"    — transparent + mix-blend-difference (default, quiet)
   *   "frost"   — a visible frosted pill around each button
   *   "dense"   — an opaque dark pill (Control Center style)
   *  Writes data-glass-buttons on the root; CSS swaps styles. */
  glassButtonStyle: "auto" | "frost" | "dense";
  /** "comfortable" | "compact" — drives paddings across tabs, cards,
   *  titlebar controls. Writes data-density on the root. */
  density: "comfortable" | "compact";
  /** "Pump" = treat the element as a full Liquid Glass button
   *  (frosted squircle, droplet rim, inset highlight, drop shadow) —
   *  the exact look of the play/pause transport button. User opts
   *  in per element type so they can ramp weight gradually without
   *  overloading the whole UI. */
  pumpTabs: boolean; // ControlBar panel tabs
  pumpTitlebar: boolean; // Gear / minimise / close
  pumpRail: boolean; // Rail Library button
  pumpGrip: boolean; // Sheet drag pill + titlebar pill
  /** Origin used for all audio stem URLs. The catalogue page URLs
   *  always live on mynoise.net (the generators are only listed there),
   *  but the stems are mirrored on both mynoise.world and mynoise.net.
   *  Some networks block one or the other, so users can choose. */
  audioHost: "https://mynoise.net" | "https://mynoise.world";
  reduceMotion: boolean;
  customBackground: string | null; // data URL or bundled-background id
  /** History of every image the user has ever uploaded as a custom
   *  background. Stored as data-URLs (browser path) or asset:// URLs
   *  (Tauri path) so the gallery survives a restart and the user can
   *  flick between previously-loaded pictures without re-picking from
   *  disk every time. Newest entries first. Capped at 12 to keep the
   *  persisted blob under a reasonable size. */
  savedBackgrounds: string[];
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
  /** When true, the close (×) button hides the window into the tray
   *  instead of quitting the app. Audio keeps playing in the
   *  background. The tray menu's "Quit" entry always exits regardless
   *  of this setting. Default ON because the user explicitly asked
   *  for "background mode" without the UI getting in the way. */
  closeToTray: boolean;
}

export const DEFAULTS: UserSettings = {
  theme: "auto",
  language: "auto",
  accentHue: 220,
  glassAlpha: 0.02,
  glassBlur: 20,
  glassSaturation: 160,
  windowRadius: 14,
  glassBorderAlpha: 0.22,
  glassButtonStyle: "auto",
  density: "comfortable",
  pumpTabs: false,
  pumpTitlebar: false,
  pumpRail: false,
  pumpGrip: false,
  audioHost: "https://mynoise.net",
  reduceMotion: false,
  customBackground: null,
  savedBackgrounds: [],
  customLogo: null,
  pinBackground: false,
  keepPlayingAcrossViews: true,
  bgPostProcess: false,
  cache: { mode: "session" },
  lastGeneratorUrl: null,
  masterVolume: 0.8,
  closeToTray: true,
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
    "--glass-saturation",
    `${s.glassSaturation ?? 160}%`,
  );
  root.style.setProperty(
    "--glass-border",
    `rgba(255, 255, 255, ${s.glassBorderAlpha ?? 0.22})`,
  );
  root.style.setProperty("--r-window", `${s.windowRadius ?? 14}px`);
  root.setAttribute("data-glass-buttons", s.glassButtonStyle ?? "auto");
  root.setAttribute("data-density", s.density ?? "comfortable");
  root.setAttribute("data-pump-tabs", s.pumpTabs ? "true" : "false");
  root.setAttribute("data-pump-titlebar", s.pumpTitlebar ? "true" : "false");
  root.setAttribute("data-pump-rail", s.pumpRail ? "true" : "false");
  root.setAttribute("data-pump-grip", s.pumpGrip ? "true" : "false");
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
