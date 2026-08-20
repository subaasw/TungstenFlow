export type WorkerMessage =
  | { kind: "progress"; renderedFrames: number; totalFrames: number }
  | { kind: "done"; outPath: string }
  | { kind: "failed"; message: string };

export type RenderJob = {
  storyboardPath: string;
  outPath: string;
  scenesPackageDir: string;
  compositionId: string;
};

export type RenderFailure = {
  reason: "crashed" | "timeout" | "out-of-memory" | "error";
  message: string;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
};

export class RenderError extends Error {
  readonly reason: RenderFailure["reason"];
  readonly exitCode: number | null;
  readonly signal: NodeJS.Signals | null;

  constructor(failure: RenderFailure) {
    super(failure.message);
    this.name = "RenderError";
    this.reason = failure.reason;
    this.exitCode = failure.exitCode;
    this.signal = failure.signal;
  }
}
