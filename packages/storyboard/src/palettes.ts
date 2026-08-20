export type Mode = "light" | "dark";

export const MODES = ["light", "dark"] as const;

export type Palette = {
  background: string;
  paper: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  series: string[];
};

type Surface = Pick<Palette, "background" | "paper" | "ink" | "muted">;
type Accents = Pick<Palette, "accent" | "accentSoft" | "series">;
type Variant = Accents & { surface?: Partial<Surface> };

const SURFACES: Record<Mode, Surface> = {
  light: { background: "#fdfaf3", paper: "#ffffff", ink: "#1f2933", muted: "#6b7280" },
  dark: { background: "#15171c", paper: "#1e212a", ink: "#eceff5", muted: "#98a1b2" },
};

const VARIANTS: Record<string, Record<Mode, Variant>> = {
  notebook: {
    light: {
      accent: "#e8590c",
      accentSoft: "#ffd8a8",
      series: ["#e8590c", "#1c7ed6", "#2f9e44", "#ae3ec9", "#d57c00"],
    },
    dark: {
      accent: "#ff922b",
      accentSoft: "#5b3413",
      series: ["#ff922b", "#4dabf7", "#69db7c", "#da77f2", "#ffd43b"],
    },
  },
  blueprint: {
    light: {
      accent: "#0c8599",
      accentSoft: "#c5f6fa",
      series: ["#0c8599", "#b58420", "#1c7ed6", "#e03131", "#2f9e44"],
      surface: { background: "#eef6fa", paper: "#ffffff", muted: "#69707e" },
    },
    dark: {
      accent: "#4dd0e1",
      accentSoft: "#1d4f63",
      series: ["#4dd0e1", "#ffd166", "#8ecae6", "#f4978e", "#a0e8af"],
      surface: { background: "#10243e", paper: "#16324f", ink: "#e8f1fb", muted: "#8fb3d9" },
    },
  },
  forest: {
    light: {
      accent: "#2f9e44",
      accentSoft: "#c3f0ca",
      series: ["#2f9e44", "#8b5e34", "#1c7ed6", "#b58420", "#7048e8"],
      surface: { background: "#f3f7f0", ink: "#1f3d2b", muted: "#5d7765" },
    },
    dark: {
      accent: "#69db7c",
      accentSoft: "#1b4332",
      series: ["#69db7c", "#d9a066", "#4dabf7", "#ffd43b", "#b197fc"],
    },
  },
  sunset: {
    light: {
      accent: "#e03131",
      accentSoft: "#ffc9c9",
      series: ["#e03131", "#ef6306", "#c57f00", "#c2255c", "#7048e8"],
      surface: { background: "#fff5f0", ink: "#3d2020", muted: "#8a6360" },
    },
    dark: {
      accent: "#ff8787",
      accentSoft: "#5c2020",
      series: ["#ff8787", "#ffa94d", "#ffd43b", "#faa2c1", "#b197fc"],
    },
  },
  slate: {
    light: {
      accent: "#1c7ed6",
      accentSoft: "#d0ebff",
      series: ["#1c7ed6", "#495057", "#0b9c70", "#c47e00", "#7048e8"],
      surface: { background: "#f4f6f8", ink: "#212529", muted: "#69727a" },
    },
    dark: {
      accent: "#4dabf7",
      accentSoft: "#1b3a5c",
      series: ["#4dabf7", "#adb5bd", "#38d9a9", "#ffd43b", "#b197fc"],
    },
  },
  mono: {
    light: {
      accent: "#d6336c",
      accentSoft: "#ffdeeb",
      series: ["#161616", "#767676", "#d6336c", "#8a9097", "#495057"],
      surface: { background: "#fafafa", ink: "#161616", muted: "#737373" },
    },
    dark: {
      accent: "#f783ac",
      accentSoft: "#5c2440",
      series: ["#f1f3f5", "#adb5bd", "#f783ac", "#868e96", "#ced4da"],
    },
  },
  amber: {
    light: {
      accent: "#b8860b",
      accentSoft: "#ffe8a3",
      series: ["#a5780a", "#8b5e34", "#2f9e44", "#1c7ed6", "#c2255c"],
      surface: { background: "#fdf8ec", paper: "#fffdf7", ink: "#3b2f14", muted: "#857041" },
    },
    dark: {
      accent: "#ffd43b",
      accentSoft: "#4d3d10",
      series: ["#ffd43b", "#d9a066", "#69db7c", "#4dabf7", "#f783ac"],
    },
  },
  ocean: {
    light: {
      accent: "#0c8599",
      accentSoft: "#c5f6fa",
      series: ["#0c8599", "#0e8194", "#1c7ed6", "#c47e00", "#e8590c"],
      surface: { background: "#f0f8fa", ink: "#10323d", muted: "#547781" },
    },
    dark: {
      accent: "#3bc9db",
      accentSoft: "#10404d",
      series: ["#3bc9db", "#22b8cf", "#4dabf7", "#ffd43b", "#ff922b"],
    },
  },
  berry: {
    light: {
      accent: "#ae3ec9",
      accentSoft: "#f3d9fa",
      series: ["#ae3ec9", "#c2255c", "#1c7ed6", "#0ba275", "#c47e00"],
      surface: { background: "#fbf4fb", ink: "#331033", muted: "#7a5c7a" },
    },
    dark: {
      accent: "#da77f2",
      accentSoft: "#4a1a4d",
      series: ["#da77f2", "#f783ac", "#4dabf7", "#38d9a9", "#ffd43b"],
    },
  },
  charcoal: {
    light: {
      accent: "#e8590c",
      accentSoft: "#ffd8a8",
      series: ["#e8590c", "#0ba174", "#1c7ed6", "#c37e00", "#c2255c"],
      surface: { background: "#f5f5f6", ink: "#1d1f21", muted: "#6b7075" },
    },
    dark: {
      accent: "#ffa94d",
      accentSoft: "#5c3d20",
      series: ["#ffa94d", "#63e6be", "#74c0fc", "#ffd43b", "#faa2c1"],
      surface: { background: "#1d1f21", paper: "#2a2d30", ink: "#f0f2f4", muted: "#9aa3ad" },
    },
  },
};

export const PALETTE_NAMES = [
  "notebook",
  "blueprint",
  "forest",
  "sunset",
  "slate",
  "mono",
  "amber",
  "ocean",
  "berry",
  "charcoal",
] as const;

export const DEFAULT_PALETTE = "notebook";
export const DEFAULT_MODE: Mode = "light";

export function paletteFor(name?: string, mode: Mode = DEFAULT_MODE): Palette {
  const variants = VARIANTS[name ?? ""] ?? VARIANTS[DEFAULT_PALETTE]!;
  const variant = variants[mode] ?? variants[DEFAULT_MODE];
  const { surface, ...accents } = variant;

  return { ...SURFACES[mode], ...surface, ...accents };
}

export const PALETTES: Record<string, Palette> = Object.fromEntries(
  PALETTE_NAMES.map((name) => [name, paletteFor(name, "light")]),
);

export type PaletteName = keyof typeof VARIANTS;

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

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);

  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
