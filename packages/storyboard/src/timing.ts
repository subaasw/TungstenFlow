import type { WordTiming } from "./schema.ts";

const TICKS_PER_SECOND = 10_000_000;

export const TAIL_PADDING_SECONDS = 0.6;

export function ticksToSeconds(ticks: number): number {
  return ticks / TICKS_PER_SECOND;
}

type RawBoundary = {
  Type?: string;
  Data?: {
    Offset?: number;
    Duration?: number;
    text?: { Text?: string };
  };
};

export function parseWordTimings(metadata: string): WordTiming[] {
  let parsed: { Metadata?: RawBoundary[] };
  try {
    parsed = JSON.parse(metadata);
  } catch (error) {
    throw new Error(
      `edge-tts metadata was not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!Array.isArray(parsed.Metadata)) {
    throw new Error("edge-tts metadata is missing its Metadata array.");
  }

  const timings: WordTiming[] = [];
  for (const entry of parsed.Metadata) {
    if (entry.Type !== "WordBoundary") continue;
    const offset = entry.Data?.Offset;
    const duration = entry.Data?.Duration;
    const text = entry.Data?.text?.Text;
    if (offset === undefined || duration === undefined || text === undefined) {
      continue;
    }
    timings.push({
      text,
      startSec: ticksToSeconds(offset),
      endSec: ticksToSeconds(offset + duration),
    });
  }

  return timings;
}

export function audioDurationSeconds(timings: WordTiming[]): number {
  if (timings.length === 0) return 0;
  return Math.max(...timings.map((t) => t.endSec));
}

export function durationInFrames(
  seconds: number,
  fps: number,
  padding = TAIL_PADDING_SECONDS,
): number {
  return Math.max(1, Math.ceil((seconds + padding) * fps));
}
