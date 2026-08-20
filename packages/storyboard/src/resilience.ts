export class StageError extends Error {
  readonly stage: string;
  readonly retryable: boolean;

  constructor(stage: string, message: string, options: { retryable?: boolean; cause?: unknown } = {}) {
    super(message, { cause: options.cause });
    this.name = "StageError";
    this.stage = stage;
    this.retryable = options.retryable ?? false;
  }
}

const RETRYABLE = [
  /rate.?limit/i,
  /429/,
  /timed? ?out/i,
  /ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EPIPE/,
  /socket hang up/i,
  /fetch failed/i,
  /\b5\d\d\b/,
  /overloaded|unavailable|temporarily/i,
  /could not parse the response/i,
  /JSON parsing failed/i,
  /response did not match schema/i,
];

export function isRetryable(error: unknown): boolean {
  if (error instanceof StageError) return error.retryable;
  const text = error instanceof Error ? `${error.message} ${String(error.cause ?? "")}` : String(error);
  return RETRYABLE.some((pattern) => pattern.test(text));
}

export function describeError(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause;
    const causeText = cause instanceof Error ? ` (${cause.message})` : "";
    return `${error.message}${causeText}`;
  }
  return String(error);
}

export async function withTimeout<T>(
  label: string,
  ms: number,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new StageError(label, `${label} timed out after ${Math.round(ms / 1000)}s`, { retryable: true }));
    }, ms);
  });

  try {
    return await Promise.race([run(controller.signal), deadline]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function withRetry<T>(
  label: string,
  run: (attempt: number) => Promise<T>,
  options: { attempts?: number; baseDelayMs?: number; onRetry?: (attempt: number, error: unknown) => void } = {},
): Promise<T> {
  const { attempts = 3, baseDelayMs = 800, onRetry } = options;
  let lastError: unknown;

  let used = 0;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    used = attempt;
    try {
      return await run(attempt);
    } catch (error) {
      lastError = error;

      if (attempt === attempts || !isRetryable(error)) break;

      onRetry?.(attempt, error);
      const backoff = baseDelayMs * 2 ** (attempt - 1);
      const jitter = backoff * 0.25 * Math.random();
      await new Promise((resolve) => setTimeout(resolve, backoff + jitter));
    }
  }

  throw new StageError(label, `${label} failed after ${used} ${used === 1 ? "attempt" : "attempts"}: ${describeError(lastError)}`, {
    cause: lastError,
  });
}

let guardsInstalled = false;

export function guardProcess(report: (kind: string, error: unknown) => void): void {
  if (guardsInstalled) return;
  guardsInstalled = true;

  process.on("unhandledRejection", (reason) => {
    report("unhandledRejection", reason);
  });

  process.on("uncaughtException", (error) => {
    report("uncaughtException", error);
  });
}
