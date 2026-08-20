import type { WordTiming } from "@repo/storyboard/schema";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const SETTLE_FRACTION = 0.8;
const FALLBACK_SPREAD_SECONDS = 3;

export type Reveal = {
  at: (index: number) => number;
  progress: (index: number) => number;
  visible: (index: number) => boolean;
};

function anchorSeconds(captions: WordTiming[], index: number, count: number): number {
  if (count <= 0) return 0;

  if (captions.length === 0) {
    return (index / count) * FALLBACK_SPREAD_SECONDS;
  }

  const spoken = captions.length * SETTLE_FRACTION;
  const wordIndex = Math.min(captions.length - 1, Math.floor((index / count) * spoken));
  return captions[wordIndex]?.startSec ?? 0;
}

export function useReveal(
  captions: WordTiming[],
  count: number,
  fadeSeconds = 0.45,
): Reveal {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const at = (index: number) => anchorSeconds(captions, index, count) * fps;

  const progress = (index: number) => {
    const start = at(index);
    return interpolate(frame, [start, start + fadeSeconds * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  };

  return { at, progress, visible: (index) => progress(index) > 0 };
}
