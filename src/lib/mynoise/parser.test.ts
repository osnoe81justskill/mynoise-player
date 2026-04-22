import { describe, it, expect } from "vitest";
import {
  decodeCompositeMap,
  decodeLevelString,
  extractLabels,
  extractPresets,
  extractShortcode,
  extractStretch,
  extractTitle,
} from "./parser";

describe("mynoise parser", () => {
  const sample = `
    <html>
    <head>
      <meta property="og:title" content="Polar Expedition — Interactive Background Ambience">
      <title>Polar Expedition — Interactive Background Ambience</title>
    </head>
    <body>
      <script>
        var stretch=[2.1,1.6,1.6,1.6,1.6,1.99,1.99,1.99,1.99,1.6];
        sourceFileA[0] = 'https://mynoise.world/Data/POLAREXPEDITION/0b.mp3';
      </script>
      <div id="s0" title="Glacier" aria-label="Glacier" role="slider"></div>
      <div id="s1" title="Distant Shore" aria-label="Distant Shore" role="slider"></div>
      <div id="s2" title="Distant River" aria-label="Distant River" role="slider"></div>
      <div id="s3" title="Close Stream" aria-label="Close Stream" role="slider"></div>
      <div id="s4" title="Ice" aria-label="Ice" role="slider"></div>
      <div id="s5" title="Cracking Ice" aria-label="Cracking Ice" role="slider"></div>
      <div id="s6" title="Footsteps" aria-label="Footsteps" role="slider"></div>
      <div id="s7" title="More footsteps" aria-label="More footsteps" role="slider"></div>
      <div id="s8" title="Husky" aria-label="Husky" role="slider"></div>
      <div id="s9" title="Faint Snow" aria-label="Faint Snow" role="slider"></div>
      <span onclick="setPreset(0.6,0.5,0,0,0,0,0,0,0,0,'Glacier Collapse');">Glacier Collapse</span>
      <span onclick="setPreset(0,0,0,0.3,0.4,0,0,0,0,0,'Frozen River');">Frozen River</span>
      <span onclick="setPreset(0.18,0.21,0.24,0.27,0.3,0.34,0.38,0.42,0.46,0.5,'White')">W</span>
    </body>
    </html>
  `;

  it("extracts the shortcode from stem URLs", () => {
    expect(extractShortcode(sample)).toBe("POLAREXPEDITION");
  });

  it("extracts the stretch array", () => {
    expect(extractStretch(sample)).toEqual([
      2.1, 1.6, 1.6, 1.6, 1.6, 1.99, 1.99, 1.99, 1.99, 1.6,
    ]);
  });

  it("falls back to neutral stretch when missing", () => {
    expect(extractStretch("<html></html>")).toEqual([
      1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6,
    ]);
  });

  it("extracts 10 band labels in order", () => {
    const labels = extractLabels(sample);
    expect(labels).toEqual([
      "Glacier",
      "Distant Shore",
      "Distant River",
      "Close Stream",
      "Ice",
      "Cracking Ice",
      "Footsteps",
      "More footsteps",
      "Husky",
      "Faint Snow",
    ]);
  });

  it("extracts presets with names and 10 floats", () => {
    const presets = extractPresets(sample);
    expect(presets).toContainEqual({
      name: "Glacier Collapse",
      values: [0.6, 0.5, 0, 0, 0, 0, 0, 0, 0, 0],
    });
    expect(presets).toContainEqual({
      name: "Frozen River",
      values: [0, 0, 0, 0.3, 0.4, 0, 0, 0, 0, 0],
    });
    expect(presets).toContainEqual({
      name: "White",
      values: [0.18, 0.21, 0.24, 0.27, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5],
    });
  });

  it("extracts title and strips the em-dash suffix", () => {
    expect(extractTitle(sample)).toBe("Polar Expedition");
  });

  it("decodes a 20-digit level string", () => {
    const v = decodeLevelString("73795745293627262966")!;
    expect(v[0]).toBeCloseTo(0.73);
    expect(v[9]).toBeCloseTo(0.66);
  });

  it("rejects invalid level strings", () => {
    expect(decodeLevelString("abc")).toBeUndefined();
    expect(decodeLevelString("123")).toBeUndefined();
  });

  it("decodes a 10-slot composite mapping", () => {
    const slots = decodeCompositeMap(
      "WOLVES0~WINTER2~WINTER3~POLAREXPEDITION5~SLEDDOGS5~POLAREXPEDITION6~SLEDDOGS6~POLAREXPEDITION7~SLEDDOGS7~WOLVES9",
    )!;
    expect(slots).toHaveLength(10);
    expect(slots[0]).toEqual({ shortcode: "WOLVES", bandIndex: 0 });
    expect(slots[3]).toEqual({ shortcode: "POLAREXPEDITION", bandIndex: 5 });
    expect(slots[9]).toEqual({ shortcode: "WOLVES", bandIndex: 9 });
  });
});
