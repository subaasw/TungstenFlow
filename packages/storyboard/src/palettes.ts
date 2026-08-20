export type Palette = {
  background: string;
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  series: string[];
};

export const PALETTES = {
  notebook: {
    background: "#fdfaf3",
    paper: "#ffffff",
    ink: "#1f2933",
    muted: "#6b7280",
    accent: "#e8590c",
    accentSoft: "#ffd8a8",
    series: ["#e8590c", "#1c7ed6", "#2f9e44", "#ae3ec9", "#f08c00"],
  },
  blueprint: {
    background: "#10243e",
    paper: "#16324f",
    ink: "#e8f1fb",
    muted: "#8fb3d9",
    accent: "#4dd0e1",
    accentSoft: "#1d4f63",
    series: ["#4dd0e1", "#ffd166", "#8ecae6", "#f4978e", "#a0e8af"],
  },
  forest: {
    background: "#f3f7f0",
    paper: "#ffffff",
    ink: "#1f3d2b",
    muted: "#5f7a68",
    accent: "#2f9e44",
    accentSoft: "#c3f0ca",
    series: ["#2f9e44", "#8b5e34", "#1c7ed6", "#e8a838", "#7048e8"],
  },
  sunset: {
    background: "#fff5f0",
    paper: "#ffffff",
    ink: "#3d2020",
    muted: "#8a6360",
    accent: "#e03131",
    accentSoft: "#ffc9c9",
    series: ["#e03131", "#f76707", "#f59f00", "#c2255c", "#7048e8"],
  },
  slate: {
    background: "#f4f6f8",
    paper: "#ffffff",
    ink: "#212529",
    muted: "#6c757d",
    accent: "#1c7ed6",
    accentSoft: "#d0ebff",
    series: ["#1c7ed6", "#495057", "#0ca678", "#f59f00", "#7048e8"],
  },
  mono: {
    background: "#fafafa",
    paper: "#ffffff",
    ink: "#161616",
    muted: "#767676",
    accent: "#d6336c",
    accentSoft: "#ffdeeb",
    series: ["#161616", "#767676", "#d6336c", "#adb5bd", "#495057"],
  },
  amber: {
    background: "#fdf8ec",
    paper: "#fffdf7",
    ink: "#3b2f14",
    muted: "#8a7444",
    accent: "#b8860b",
    accentSoft: "#ffe8a3",
    series: ["#b8860b", "#8b5e34", "#2f9e44", "#1c7ed6", "#c2255c"],
  },
  ocean: {
    background: "#f0f8fa",
    paper: "#ffffff",
    ink: "#10323d",
    muted: "#5a7f8a",
    accent: "#0c8599",
    accentSoft: "#c5f6fa",
    series: ["#0c8599", "#1098ad", "#1c7ed6", "#f59f00", "#e8590c"],
  },
  berry: {
    background: "#fbf4fb",
    paper: "#ffffff",
    ink: "#331033",
    muted: "#7a5c7a",
    accent: "#ae3ec9",
    accentSoft: "#f3d9fa",
    series: ["#ae3ec9", "#c2255c", "#1c7ed6", "#0ca678", "#f59f00"],
  },
  charcoal: {
    background: "#1d1f21",
    paper: "#2a2d30",
    ink: "#f0f2f4",
    muted: "#9aa3ad",
    accent: "#ffa94d",
    accentSoft: "#5c3d20",
    series: ["#ffa94d", "#63e6be", "#74c0fc", "#ffd43b", "#faa2c1"],
  },
} as const satisfies Record<string, Palette>;

export const PALETTE_NAMES = Object.keys(PALETTES) as (keyof typeof PALETTES)[];

export type PaletteName = keyof typeof PALETTES;

export const FILL_STYLES = [
  "solid",
  "hachure",
  "cross-hatch",
  "zigzag",
  "dots",
  "dashed",
] as const;

export type FillStyle = (typeof FILL_STYLES)[number];

export const SKETCHINESS = ["tight", "natural", "loose"] as const;
export type Sketchiness = (typeof SKETCHINESS)[number];

export const ROUGHNESS: Record<
  Sketchiness,
  { roughness: number; bowing: number; fillWeight: number; hachureAngle: number }
> = {
  tight: { roughness: 1.1, bowing: 1, fillWeight: 2, hachureAngle: -41 },
  natural: { roughness: 1.9, bowing: 1.6, fillWeight: 2.6, hachureAngle: -37 },
  loose: { roughness: 2.8, bowing: 2.3, fillWeight: 3.2, hachureAngle: -52 },
};

export function paletteFor(name: string | undefined): Palette {
  return (PALETTES as Record<string, Palette>)[name ?? ""] ?? PALETTES.notebook;
}
