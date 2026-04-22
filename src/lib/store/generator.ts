import { writable } from "svelte/store";
import type { GeneratorMeta, Preset } from "../mynoise/parser";
import { persisted } from "./persist";

/** Currently active generator metadata (null before any is loaded). */
export const currentGenerator = writable<GeneratorMeta | null>(null);

/** Ten band levels in 0..1. Reset/load operations replace this. */
export const bands = writable<number[]>(new Array(10).fill(0.3));

/** Favourite generator URLs. */
export const favourites = persisted<string[]>("mynoise.favourites", []);

/** Custom user-saved presets, keyed by shortcode. */
export const customPresets = persisted<Record<string, Preset[]>>(
  "mynoise.customPresets",
  {},
);

/** The iEQ curve — per-band compensation in 0..1. */
export const ieqCurve = persisted<number[]>(
  "mynoise.ieq",
  new Array(10).fill(0),
);

export type IeqMode = "off" | "balanced" | "full";
export const ieqMode = persisted<IeqMode>("mynoise.ieqMode", "off");
