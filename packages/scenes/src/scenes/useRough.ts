import { useMemo } from "react";
import rough from "roughjs";
import type { Options } from "roughjs/bin/core";
import { RoughGenerator } from "roughjs/bin/generator";

export function useRoughGenerator(): RoughGenerator {
  return useMemo(() => rough.generator(), []);
}

export const HAND_DRAWN: Options = {
  roughness: 1.9,
  bowing: 1.6,
  strokeWidth: 2.8,
  fillWeight: 2.6,
  hachureGap: 9,
  hachureAngle: -37,
  disableMultiStroke: false,
  preserveVertices: false,
};

export function seedFor(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2 ** 31;
}
