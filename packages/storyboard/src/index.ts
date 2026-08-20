export {
  drawCommandSchema,
  sceneSchema,
  storyboardSchema,
  visualSchema,
  FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type DrawCommand,
  type Scene,
  type Storyboard,
  type TimedScene,
  type TimedStoryboard,
  type Visual,
  type WordTiming,
} from "./schema.ts";

export {
  PALETTES,
  PALETTE_NAMES,
  FILL_STYLES,
  SKETCHINESS,
  ROUGHNESS,
  paletteFor,
  type Palette,
  type PaletteName,
  type FillStyle,
  type Sketchiness,
} from "./palettes.ts";
export { VOICES, isVoiceId, type VoiceId } from "./voices.ts";
export {
  cacheKey,
  fileCache,
  memoryCache,
  summarizeCache,
  type CacheStore,
  type CacheEntrySummary,
} from "./cache.ts";
export {
  StageError,
  describeError,
  guardProcess,
  isRetryable,
  withRetry,
  withTimeout,
} from "./resilience.ts";
export { generateStoryboard, systemPrompt } from "./generate.ts";
export { research, researchPrompt, type Research, type Source } from "./research.ts";
export { narrate, runDirectory, DEFAULT_VOICE } from "./narrate.ts";
export { findProblems } from "./validate.ts";
export {
  audioDurationSeconds,
  durationInFrames,
  parseWordTimings,
  ticksToSeconds,
  TAIL_PADDING_SECONDS,
} from "./timing.ts";
