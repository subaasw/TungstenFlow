import assert from "node:assert/strict";
import test from "node:test";
import { StageError, describeError, isRetryable, withRetry, withTimeout } from "./resilience.ts";

test("transient network and rate-limit failures are retryable", () => {
  for (const message of [
    "Rate limit exceeded",
    "429 Too Many Requests",
    "ECONNRESET",
    "socket hang up",
    "fetch failed",
    "503 Service Unavailable",
    "The service is temporarily overloaded",
    "No object generated: could not parse the response",
    "JSON parsing failed: Text: {\"title\"",
  ]) {
    assert.equal(isRetryable(new Error(message)), true, message);
  }
});

test("a genuine mistake is not retried", () => {
  for (const message of [
    "Authentication Fails, Your api key is invalid",
    "Storyboard still invalid after one repair attempt",
    "edge-tts produced no word timings",
  ]) {
    assert.equal(isRetryable(new Error(message)), false, message);
  }
});

test("a StageError carries its own retryable flag", () => {
  assert.equal(isRetryable(new StageError("render", "boom", { retryable: true })), true);
  assert.equal(isRetryable(new StageError("render", "boom")), false);
});

test("a retryable failure succeeds on a later attempt", async () => {
  let calls = 0;
  const result = await withRetry(
    "flaky",
    async () => {
      calls++;
      if (calls < 3) throw new Error("ECONNRESET");
      return "recovered";
    },
    { baseDelayMs: 1 },
  );

  assert.equal(result, "recovered");
  assert.equal(calls, 3);
});

test("a non-retryable failure stops immediately", async () => {
  let calls = 0;
  await assert.rejects(
    withRetry(
      "fatal",
      async () => {
        calls++;
        throw new Error("api key is invalid");
      },
      { baseDelayMs: 1 },
    ),
    /fatal failed/,
  );

  assert.equal(calls, 1);
});

test("exhausting retries reports the underlying cause", async () => {
  await assert.rejects(
    withRetry("upload", async () => { throw new Error("ETIMEDOUT"); }, { attempts: 2, baseDelayMs: 1 }),
    (error: StageError) => {
      assert.equal(error.stage, "upload");
      assert.match(error.message, /ETIMEDOUT/);
      return true;
    },
  );
});

test("a hung operation is cut off at the deadline and marked retryable", async () => {
  await assert.rejects(
    withTimeout("stuck", 40, () => new Promise(() => {})),
    (error: StageError) => {
      assert.equal(error.stage, "stuck");
      assert.equal(error.retryable, true);
      return true;
    },
  );
});

test("a fast operation passes through the timeout untouched", async () => {
  assert.equal(await withTimeout("quick", 1000, async () => "done"), "done");
});

test("the timeout signals abort so work can stop itself", async () => {
  let aborted = false;
  await assert.rejects(
    withTimeout("abortable", 30, (signal) => {
      signal.addEventListener("abort", () => {
        aborted = true;
      });
      return new Promise(() => {});
    }),
  );

  assert.equal(aborted, true);
});

test("error descriptions include the underlying cause", () => {
  const error = new Error("outer", { cause: new Error("inner detail") });
  assert.match(describeError(error), /outer.*inner detail/);
});
