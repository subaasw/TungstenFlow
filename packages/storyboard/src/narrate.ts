import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { FPS, type Storyboard, type TimedScene, type TimedStoryboard } from "./schema.ts";
import { audioDurationSeconds, durationInFrames, parseWordTimings } from "./timing.ts";

export const DEFAULT_VOICE = "en-US-AriaNeural";

export function runDirectory(scenesPackageDir: string, runId: string): string {
  return join(scenesPackageDir, "public", "generated", runId);
}

export async function narrate(
  storyboard: Storyboard,
  options: {
    runId: string;
    scenesPackageDir: string;
    voice?: string;
    fps?: number;
    onProgress?: (done: number, total: number) => void;
  },
): Promise<TimedStoryboard> {
  const { runId, scenesPackageDir, voice = DEFAULT_VOICE, fps = FPS, onProgress } = options;
  const outputDir = runDirectory(scenesPackageDir, runId);
  await mkdir(outputDir, { recursive: true });

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
    wordBoundaryEnabled: true,
  });

  try {
    const scenes: TimedScene[] = [];

    for (const scene of storyboard.scenes) {
      const sceneDir = join(outputDir, scene.id);
      await mkdir(sceneDir, { recursive: true });

      const { audioFilePath, metadataFilePath } = await tts.toFile(sceneDir, scene.narration);

      if (!metadataFilePath) {
        throw new Error(`edge-tts returned no metadata file for scene "${scene.id}".`);
      }

      const captions = parseWordTimings(await readFile(metadataFilePath, "utf8"));
      if (captions.length === 0) {
        throw new Error(`edge-tts produced no word timings for scene "${scene.id}".`);
      }

      await rename(audioFilePath, join(outputDir, `${scene.id}.mp3`));
      await rm(sceneDir, { recursive: true, force: true });

      scenes.push({
        ...scene,
        audioPath: `generated/${runId}/${scene.id}.mp3`,
        durationInFrames: durationInFrames(audioDurationSeconds(captions), fps),
        captions,
      });

      onProgress?.(scenes.length, storyboard.scenes.length);
    }

    const timed: TimedStoryboard = { ...storyboard, runId, fps, scenes };
    await writeFile(
      join(outputDir, "storyboard.json"),
      JSON.stringify(timed, null, 2),
      "utf8",
    );
    return timed;
  } finally {
    tts.close();
  }
}
