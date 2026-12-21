/**
 * The one theme file for the AnUIme ad. Every colour, font, timing and safe-area
 * value used by scenes and components comes from here.
 *
 * Brand palette: AnUIme brand kit. World colours: `worldInk` in
 * anuime/src/lib/anuime/concept-art.ts (copied verbatim).
 */
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FPS = 60;
export const W = 1080;
export const H = 1920;
export const DURATION = 30 * FPS;

/** Seconds to frames. */
export const f = (s: number) => Math.round(s * FPS);

export const brand = {
  navy: "#07152F",
  navyDeep: "#040C1D",
  cyan: "#22D3EE",
  blue: "#60A5FA",
  violet: "#8B5CF6",
  pink: "#F472B6",
  white: "#F5F7FB",
  mist: "#B8C4DA",
} as const;

export type WorldId = "kira" | "mochi" | "atlas";

/** worldInk from the AnUIme repo, plus the canon names used on screen. */
export const worlds = {
  kira: {
    bg: "#100e24",
    surface: "#1a1736",
    accent: "#8b5cf6",
    accentText: "#b9a2ff",
    onAccent: "#07060f",
    text: "#ecebf5",
    muted: "#c9cbd6",
    signal: "#22D3EE",
    name: "Kira Tsukishiro",
    place: "Signal District",
    tag: "Hikari",
  },
  mochi: {
    bg: "#fff4e9",
    surface: "#fffaf4",
    accent: "#e27fa3",
    accentText: "#a63d66",
    onAccent: "#3b2a33",
    text: "#3b2a33",
    muted: "#6f5562",
    lavender: "#c7b8ea",
    gold: "#dcc59f",
    blush: "#f2afc5",
    name: "Yume \u201cMochi\u201d Mochizuki",
    place: "Dream Atelier",
    tag: "The Remembering Book",
  },
  atlas: {
    bg: "#1f2733",
    surface: "#273243",
    accent: "#5ad1e6",
    accentText: "#5ad1e6",
    onAccent: "#1f2733",
    text: "#e6eef5",
    muted: "#a9c3d4",
    steel: "#215db5",
    name: "Atlas Rennick",
    place: "Architect Hangar",
    tag: "Rivet + Gridforge",
  },
} as const;

/** Caption colours per speaker, all on the caption plate (brand.navy at 88%). */
export const speakers = {
  narrator: { label: "", hi: brand.cyan },
  kira: { label: "KIRA", hi: "#b9a2ff" },
  mochi: { label: "MOCHI", hi: brand.pink },
  atlas: { label: "ATLAS", hi: worlds.atlas.accent },
} as const;
export type Speaker = keyof typeof speakers;

/** 9:16 safe areas from the brief: keep text out of the top 250px and bottom 400px. */
export const safe = { top: 250, bottom: H - 400, side: 64 } as const;

/** Scene windows in frames [from, to). Neighbouring scenes overlap for transitions. */
export const scenes = {
  hook: [0, f(3.2)],
  kira: [f(3.0), f(9.2)],
  mochi: [f(9.0), f(15.2)],
  atlas: [f(15.0), f(21.2)],
  proof: [f(21.0), f(26.2)],
  cta: [f(26.0), DURATION],
} as const;

// Variable fonts from @fontsource-variable (the same families the AnUIme site ships),
// copied to public/fonts by scripts/setup-assets.sh.
const face = (family: string, file: string) =>
  loadFont({ family, url: staticFile(`fonts/${file}`), weight: "100 900", format: "woff2" });
face("AnUIme Display", "space-grotesk-latin-wght-normal.woff2");
face("AnUIme UI", "geist-latin-wght-normal.woff2");
face("AnUIme Mono", "geist-mono-latin-wght-normal.woff2");

/** One display face (Space Grotesk) and one UI face (Geist, with its mono cut for code). */
export const fonts = {
  display: "'AnUIme Display', sans-serif",
  ui: "'AnUIme UI', sans-serif",
  mono: "'AnUIme Mono', monospace",
} as const;

/** Spring presets. */
export const springs = {
  snappy: { damping: 14, stiffness: 180, mass: 0.6 },
  soft: { damping: 18, stiffness: 90, mass: 0.9 },
  pop: { damping: 9, stiffness: 220, mass: 0.5 },
  heavy: { damping: 22, stiffness: 140, mass: 1.4 },
} as const;
