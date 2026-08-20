import { fork } from "node:child_process";
import { RenderError, type RenderJob, type WorkerMessage } from "./protocol.ts";

export type SuperviseOptions = {
  workerPath: string;
  job: RenderJob;
  timeoutMs: number;
  maxMemoryMb: number;
  onProgress?: (renderedFrames: number, totalFrames: number) => void;
};

export function supervise(options: SuperviseOptions): Promise<string> {
  const { workerPath, job, timeoutMs, maxMemoryMb, onProgress } = options;

  return new Promise<string>((resolve, reject) => {
    const child = fork(workerPath, {
      execArgv: [`--max-old-space-size=${maxMemoryMb}`],
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });

    let settled = false;
    let failureMessage: string | undefined;
    let timedOut = false;

    let stderrText = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      if (stderrText.length < 8000) stderrText += chunk.toString();
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };

    child.on("message", (message: WorkerMessage) => {
      if (message.kind === "progress") {
        onProgress?.(message.renderedFrames, message.totalFrames);
      } else if (message.kind === "failed") {
        failureMessage = message.message;
      } else if (message.kind === "done") {
        finish(() => resolve(message.outPath));
      }
    });

    child.on("error", (error) => {
      finish(() =>
        reject(
          new RenderError({
            reason: "error",
            message: `Could not start the render worker: ${error.message}`,
            exitCode: null,
            signal: null,
          }),
        ),
      );
    });

    child.on("exit", (code, signal) => {
      finish(() => {
        if (timedOut) {
          reject(
            new RenderError({
              reason: "timeout",
              message: `Render exceeded ${timeoutMs}ms and was killed.`,
              exitCode: code,
              signal,
            }),
          );
          return;
        }

        if (failureMessage !== undefined) {
          reject(
            new RenderError({
              reason: "error",
              message: failureMessage,
              exitCode: code,
              signal,
            }),
          );
          return;
        }

        if (code === 0) {
          reject(
            new RenderError({
              reason: "crashed",
              message: "Render worker exited without producing a video.",
              exitCode: code,
              signal,
            }),
          );
          return;
        }

        const outOfMemory =
          /JavaScript heap out of memory|Allocation failed/.test(stderrText) || signal === "SIGABRT";

        reject(
          new RenderError({
            reason: outOfMemory ? "out-of-memory" : "crashed",
            message: outOfMemory
              ? `Render ran out of memory (cap ${maxMemoryMb}MB).`
              : `Render worker exited unexpectedly (code ${code}, signal ${signal}).${
                  stderrText ? ` Worker: ${workerPath}. Error: ${stderrText.trim().slice(0, 700)}` : ` Worker: ${workerPath}.`
                }`,
            exitCode: code,
            signal,
          }),
        );
      });
    });

    child.send(job);
  });
}
