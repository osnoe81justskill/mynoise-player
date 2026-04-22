/**
 * myNoise page parser.
 *
 * Fetches a generator page (either directly or via the Tauri `fetch_page`
 * command) and extracts everything we need to play it back: the
 * generator short-code, per-band labels, the `stretch` array controlling
 * seamless loop scheduling, the list of curated presets, and background
 * artwork URLs.
 *
 * The site is public HTML with no auth. See README for the reverse-engineering
 * notes.
 */

export interface Preset {
  name: string;
  values: number[]; // 10 floats in 0..1
}

export interface GeneratorMeta {
  /** Original page URL (as supplied by user). */
  url: string;
  /** Four-to-fifteen letter upper-case id e.g. "POLAREXPEDITION". */
  shortcode: string;
  /** Display title from <title> or og:title. */
  title: string;
  /** URL of large background photo. */
  bgImage: string;
  /** URL of 512px album art. */
  albumImage: string;
  /** 10 human labels for the 10 bands. */
  labels: string[];
  /** 10 stretch factors used by the scheduler. 0 means the track is a
      steady-state loop (no alternating A/B scheduling needed). */
  stretch: number[];
  /** Curated presets found in the page body. */
  presets: Preset[];
  /** Optional initial slider values if the URL had a ?l= param. */
  initialValues?: number[];
  /** Initial animation settings if URL had ?a=..&am=.. */
  animation?: { enabled: boolean; mode?: string; speed?: number };
  /** Initial tape-speed factor if URL had ?d= (detune). */
  tapeSpeed?: number;
  /** Custom composite mapping if URL was a custom.php (GEN+index per band). */
  compositeMap?: CompositeSlot[];
  /** Host base (typically mynoise.world) for audio stems. */
  audioHost: string;
}

export interface CompositeSlot {
  shortcode: string; // e.g. "POLAREXPEDITION"
  bandIndex: number; // 0..9 — which band to take from source generator
}

export interface AudioStemUrls {
  /** Exactly 10 entries. Each is a pair (A, B) of URLs. */
  stems: Array<{ a: string; b: string }>;
}

/** Pull the short-code by finding the first `/Data/{CODE}/` occurrence
    in the page. myNoise references stems as `Data/RAIN/0a` (no extension —
    the site appends `.mp3` / `.ogg` at runtime), and the same `{CODE}` also
    appears in album-art and background URLs like `/Data/RAIN/album@128.jpg`.
    We accept either so the parser works across all 124 generators. */
export function extractShortcode(html: string): string | null {
  // 1. Prefer a direct stem reference (most authoritative).
  const stemMatch = html.match(/Data\/([A-Z0-9_-]+)\/[0-9][ab](?:\.(?:mp3|ogg|webm))?/);
  if (stemMatch) return stemMatch[1];
  // 2. Fall back to any `/Data/{CODE}/` asset path (album art, bg, etc).
  const anyMatch = html.match(/\/Data\/([A-Z0-9_-]{2,})\/[A-Za-z0-9@._-]+/);
  return anyMatch ? anyMatch[1] : null;
}

/** Parse `var stretch=[2.1,1.6,...]` (10 floats). */
export function extractStretch(html: string): number[] {
  const m = html.match(/var\s+stretch\s*=\s*\[([^\]]+)\]/);
  if (!m) return new Array(10).fill(1.6);
  const nums = m[1]
    .split(",")
    .map((s) => parseFloat(s.trim()))
    .filter((n) => !Number.isNaN(n));
  if (nums.length !== 10) {
    // Pad/truncate defensively.
    const padded = nums.slice(0, 10);
    while (padded.length < 10) padded.push(1.6);
    return padded;
  }
  return nums;
}

/** Parse the ten `<div id="s0" aria-label="Glacier">` labels. */
export function extractLabels(html: string): string[] {
  const labels: string[] = new Array(10).fill("");
  const re = /<div[^>]*id=["']s(\d)["'][^>]*aria-label=["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const idx = parseInt(m[1], 10);
    if (idx >= 0 && idx < 10) labels[idx] = decodeHtmlEntities(m[2]);
  }
  // Fallback to generic labels if the page uses a different layout.
  for (let i = 0; i < 10; i++) {
    if (!labels[i]) labels[i] = `Band ${i + 1}`;
  }
  return labels;
}

/** Parse every `onclick="setPreset(0.1,0.2,...,'Name')"`. */
export function extractPresets(html: string): Preset[] {
  const presets: Preset[] = [];
  const re =
    /setPreset\s*\(\s*([\d.+\-eE]+(?:\s*,\s*[\d.+\-eE]+){9})\s*,\s*["']([^"']*)["']\s*\)/g;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = re.exec(html)) !== null) {
    const values = m[1].split(",").map((s) => clamp(parseFloat(s.trim()), 0, 1));
    const rawName = decodeHtmlEntities(m[2]).trim();
    if (!rawName) continue;
    const key = `${rawName}|${values.join(",")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    presets.push({ name: rawName, values });
  }
  return presets;
}

export function extractTitle(html: string): string {
  const og = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
  if (og) return decodeHtmlEntities(og[1]).split("—")[0].trim();
  const t = html.match(/<title>([^<]+)<\/title>/i);
  if (t) return decodeHtmlEntities(t[1]).split("—")[0].trim();
  return "myNoise generator";
}

/** Decode the `?l=73795745...` 20-digit per-generator slider string.
    2 digits per slider, each a percentage (0..99) mapped to 0..1. */
export function decodeLevelString(l: string): number[] | undefined {
  if (!/^\d{20}$/.test(l)) return undefined;
  const out: number[] = [];
  for (let i = 0; i < 10; i++) {
    const pct = parseInt(l.substring(i * 2, i * 2 + 2), 10);
    out.push(clamp(pct / 100, 0, 1));
  }
  return out;
}

/** Decode the `&m=WOLVES0~WOLVES1~...` composite mapping. */
export function decodeCompositeMap(m: string): CompositeSlot[] | undefined {
  const parts = m.split("~");
  if (parts.length === 0) return undefined;
  const slots: CompositeSlot[] = [];
  for (const raw of parts) {
    const match = raw.match(/^([A-Z0-9_-]+?)(\d{1,2})$/);
    if (!match) return undefined;
    slots.push({ shortcode: match[1], bandIndex: parseInt(match[2], 10) });
  }
  // Only accept 10-slot composites (the myNoise standard).
  return slots.length === 10 ? slots : undefined;
}

export interface ParseOptions {
  /** Optional fetcher — allows using Tauri's command instead of browser fetch. */
  fetch?: (url: string) => Promise<string>;
  /** Host for audio stems. myNoise serves audio from a different host. */
  audioHost?: string;
}

export async function parseGenerator(
  pageUrl: string,
  opts: ParseOptions = {},
): Promise<GeneratorMeta> {
  const fetcher = opts.fetch ?? defaultFetch;
  const html = await fetcher(pageUrl);

  const url = new URL(pageUrl);
  const params = url.searchParams;

  const shortcode =
    extractShortcode(html) ??
    inferShortcodeFromComposite(params.get("m")) ??
    "UNKNOWN";

  const title = params.get("title") ? decodeURIComponent(params.get("title")!) : extractTitle(html);
  const labels = extractLabels(html);
  const stretch = extractStretch(html);
  const presets = extractPresets(html);

  const bgImage = `https://mynoise.net/Data/${shortcode}/bg.jpg`;
  const albumImage = `https://mynoise.net/Data/${shortcode}/album@512.jpg`;

  const initialValues = params.get("l") ? decodeLevelString(params.get("l")!) : undefined;
  const compositeMap = params.get("m") ? decodeCompositeMap(params.get("m")!) : undefined;

  const aParam = params.get("a");
  const animation = aParam !== null
    ? {
        enabled: aParam !== "0",
        mode: params.get("am") ?? undefined,
        speed: aParam ? parseFloat(aParam) : undefined,
      }
    : undefined;

  const dParam = params.get("d");
  const tapeSpeed = dParam ? parseFloat(dParam) : undefined;

  return {
    url: pageUrl,
    shortcode,
    title,
    bgImage,
    albumImage,
    labels,
    stretch,
    presets,
    initialValues,
    animation,
    tapeSpeed,
    compositeMap,
    audioHost: opts.audioHost ?? "https://mynoise.world",
  };
}

/** Build the 20 audio stem URLs (either standard or composite). */
export function buildStemUrls(
  meta: GeneratorMeta,
  preferOgg = false,
): AudioStemUrls {
  const ext = preferOgg ? ".ogg" : ".mp3";
  const stems: AudioStemUrls["stems"] = [];

  if (meta.compositeMap) {
    for (const slot of meta.compositeMap) {
      stems.push({
        a: `${meta.audioHost}/Data/${slot.shortcode}/${slot.bandIndex}a${ext}`,
        b: `${meta.audioHost}/Data/${slot.shortcode}/${slot.bandIndex}b${ext}`,
      });
    }
  } else {
    for (let i = 0; i < 10; i++) {
      stems.push({
        a: `${meta.audioHost}/Data/${meta.shortcode}/${i}a${ext}`,
        b: `${meta.audioHost}/Data/${meta.shortcode}/${i}b${ext}`,
      });
    }
  }

  return { stems };
}

function defaultFetch(url: string): Promise<string> {
  return fetch(url, { headers: { Accept: "text/html" } }).then((r) => r.text());
}

function inferShortcodeFromComposite(m: string | null): string | null {
  if (!m) return null;
  const first = m.split("~")[0];
  const match = first.match(/^([A-Z0-9_-]+?)\d{1,2}$/);
  return match ? match[1] : null;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&bull;/g, "•")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
