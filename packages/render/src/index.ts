import { createRequire } from "node:module";
import type { RenderJob } from "./protocol.ts";
import { supervise } from "./supervise.ts";

function defaultWorkerPath(): string {
  return createRequire(import.meta.url).resolve("@repo/render/worker");
}

export type RenderOptions = RenderJob & {
  timeoutMs?: number;
  maxMemoryMb?: number;
  workerPath?: string;
  onProgress?: (renderedFrames: number, totalFrames: number) => void;
};

export function renderInSandbox(options: RenderOptions): Promise<string> {
  const {
    timeoutMs = 10 * 60 * 1000,
    maxMemoryMb = 2048,
    workerPath,
    onProgress,
    ...job
  } = options;

  return supervise({
    workerPath: workerPath ?? defaultWorkerPath(),
    job,
    timeoutMs,
    maxMemoryMb,
    onProgress,
  });
}

export { supervise } from "./supervise.ts";
export {
  RenderError,
  type RenderFailure,
  type RenderJob,
  type WorkerMessage,
} from "./protocol.ts";
