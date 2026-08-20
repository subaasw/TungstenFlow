import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { RenderJob, WorkerMessage } from "./protocol.ts";

function send(message: WorkerMessage): void {
  process.send?.(message);
}

async function run(job: RenderJob): Promise<void> {
  const storyboard = JSON.parse(await readFile(job.storyboardPath, "utf8"));

  const serveUrl = await bundle({
    entryPoint: join(job.scenesPackageDir, "src", "index.ts"),
    onProgress: () => undefined,
  });

  const inputProps = { storyboard };

  const composition = await selectComposition({
    serveUrl,
    id: job.compositionId,
    inputProps,
  });

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: job.outPath,
    inputProps,
    onProgress: ({ renderedFrames }) => {
      send({ kind: "progress", renderedFrames, totalFrames: composition.durationInFrames });
    },
  });

  send({ kind: "done", outPath: job.outPath });
}

process.on("message", (job: RenderJob) => {
  run(job)
    .then(() => process.exit(0))
    .catch((error: unknown) => {
      send({
        kind: "failed",
        message: error instanceof Error ? error.message : String(error),
      });
      process.exit(1);
    });
});
