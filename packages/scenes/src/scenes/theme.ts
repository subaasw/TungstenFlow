import { paletteFor, ROUGHNESS, type Mode, type Palette } from "@repo/storyboard/schema";
import { createContext, useContext } from "react";

export type Design = {
  palette: string;
  mode: Mode;
  fillStyle: string;
  sketchiness: "tight" | "natural" | "loose";
};

export type Theme = Palette & {
  mode: Mode;
  fontFamily: string;
  monoFamily: string;
  fillStyle: string;
  roughness: number;
  bowing: number;
  fillWeight: number;
  hachureAngle: number;
};

const FONT =
  '"Comic Sans MS", "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive, system-ui';
const MONO = '"JetBrains Mono", "Fira Code", ui-monospace, "SF Mono", Menlo, monospace';

export function createTheme(design?: Partial<Design>): Theme {
  const mode: Mode = design?.mode === "dark" ? "dark" : "light";
  const palette = paletteFor(design?.palette, mode);
  const rough = ROUGHNESS[design?.sketchiness ?? "natural"] ?? ROUGHNESS.natural;

  return {
    ...palette,
    mode,
    fontFamily: FONT,
    monoFamily: MONO,
    fillStyle: design?.fillStyle ?? "solid",
    roughness: rough.roughness,
    bowing: rough.bowing,
    fillWeight: rough.fillWeight,
    hachureAngle: rough.hachureAngle,
  };
}

export const ThemeContext = createContext<Theme>(createTheme());

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
