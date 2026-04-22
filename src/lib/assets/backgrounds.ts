/**
 * Bundled backgrounds.
 *
 * "Sakura Pagoda" is a user-supplied illustration bundled at build time
 * via Vite's `?url` import — it becomes part of the binary, no network
 * fetch needed. The remaining moods are rendered as SVG data URIs — pure
 * gradients over fractal noise. They work at any resolution, add almost
 * no binary weight, and can be tinted at runtime.
 *
 * Each entry exposes:
 *  – `id`       stable key for settings persistence
 *  – `name`     display label in Settings
 *  – `preview`  CSS background value for the Settings thumbnail
 *  – `src`      image URL used as the actual <BgLayer> image
 */

import sakuraPagodaUrl from "../../assets/backgrounds/sakura-pagoda.jpg";

interface BundledBg {
  id: string;
  name: string;
  preview: string;
  src: string;
}

/**
 * Build a vertical gradient SVG data URI at 1920×1200. Includes a faint
 * fractal-noise overlay to avoid banding on flat gradients.
 */
function gradientSvg(stops: Array<[string, number]>, angleDeg = 165): string {
  const stopEls = stops
    .map(([c, p]) => `<stop offset="${p}%" stop-color="${c}"/>`)
    .join("");
  const rad = (angleDeg * Math.PI) / 180;
  const x1 = 50 - Math.cos(rad) * 50;
  const y1 = 50 - Math.sin(rad) * 50;
  const x2 = 50 + Math.cos(rad) * 50;
  const y2 = 50 + Math.sin(rad) * 50;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1920 1200' preserveAspectRatio='xMidYMid slice'>
    <defs>
      <linearGradient id='g' x1='${x1}%' y1='${y1}%' x2='${x2}%' y2='${y2}%'>${stopEls}</linearGradient>
      <filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0'/></filter>
    </defs>
    <rect width='100%' height='100%' fill='url(#g)'/>
    <rect width='100%' height='100%' filter='url(#n)' opacity='0.55'/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function cssGrad(stops: Array<[string, number]>, angleDeg = 165): string {
  return `linear-gradient(${angleDeg}deg, ${stops.map(([c, p]) => `${c} ${p}%`).join(", ")})`;
}

export const BUNDLED_BACKGROUNDS: BundledBg[] = [
  {
    id: "sakura-pagoda",
    name: "Sakura Pagoda",
    preview: `url(${sakuraPagodaUrl}) center/cover no-repeat`,
    src: sakuraPagodaUrl,
  },
  {
    id: "aurora",
    name: "Aurora",
    preview: cssGrad([
      ["#0b1a2f", 0],
      ["#1f3a66", 40],
      ["#3b8f7a", 75],
      ["#86e57a", 100],
    ]),
    src: gradientSvg(
      [
        ["#0b1a2f", 0],
        ["#1f3a66", 40],
        ["#3b8f7a", 75],
        ["#86e57a", 100],
      ],
      165,
    ),
  },
  {
    id: "dusk",
    name: "Dusk",
    preview: cssGrad([
      ["#120a22", 0],
      ["#3a1f4a", 40],
      ["#c15e7a", 80],
      ["#ffd27a", 100],
    ]),
    src: gradientSvg(
      [
        ["#120a22", 0],
        ["#3a1f4a", 40],
        ["#c15e7a", 80],
        ["#ffd27a", 100],
      ],
      200,
    ),
  },
  {
    id: "lagoon",
    name: "Lagoon",
    preview: cssGrad([
      ["#061222", 0],
      ["#123c66", 40],
      ["#2aa0b3", 80],
      ["#bdf1ea", 100],
    ]),
    src: gradientSvg(
      [
        ["#061222", 0],
        ["#123c66", 40],
        ["#2aa0b3", 80],
        ["#bdf1ea", 100],
      ],
      170,
    ),
  },
  {
    id: "ember",
    name: "Ember",
    preview: cssGrad([
      ["#100606", 0],
      ["#3d0f0b", 40],
      ["#a0341e", 75],
      ["#ffb05a", 100],
    ]),
    src: gradientSvg(
      [
        ["#100606", 0],
        ["#3d0f0b", 40],
        ["#a0341e", 75],
        ["#ffb05a", 100],
      ],
      180,
    ),
  },
  {
    id: "mist",
    name: "Mist",
    preview: cssGrad([
      ["#0a0e18", 0],
      ["#1e2a3a", 45],
      ["#4b6077", 85],
      ["#9fb2c2", 100],
    ]),
    src: gradientSvg(
      [
        ["#0a0e18", 0],
        ["#1e2a3a", 45],
        ["#4b6077", 85],
        ["#9fb2c2", 100],
      ],
      160,
    ),
  },
  {
    id: "meadow",
    name: "Meadow",
    preview: cssGrad([
      ["#0d1a0f", 0],
      ["#1f3a22", 45],
      ["#65a464", 80],
      ["#d4e8b6", 100],
    ]),
    src: gradientSvg(
      [
        ["#0d1a0f", 0],
        ["#1f3a22", 45],
        ["#65a464", 80],
        ["#d4e8b6", 100],
      ],
      175,
    ),
  },
];
