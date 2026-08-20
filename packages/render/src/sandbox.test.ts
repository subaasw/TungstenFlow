import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { RenderError } from "./protocol.ts";

async function runWithWorker(
  workerSource: string,
  options: { timeoutMs?: number } = {},
): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "render-sandbox-test-"));
  const workerPath = join(dir, "worker.mjs");
  await writeFile(workerPath, workerSource, "utf8");

  const { supervise } = await import("./supervise.ts");
  return await supervise({
    workerPath,
    job: { storyboardPath: "x", outPath: "out.mp4", scenesPackageDir: "v", compositionId: "c" },
    timeoutMs: options.timeoutMs ?? 5000,
    maxMemoryMb: 256,
  });
}

test("resolves with the output path when the worker succeeds", async () => {
  const out = await runWithWorker(`
    process.on("message", () => {
      process.send({ kind: "done", outPath: "/tmp/ok.mp4" });
      process.exit(0);
    });
  `);
  assert.equal(out, "/tmp/ok.mp4");
});

test("a worker crash becomes a RenderError, not a thrown process", async () => {
  await assert.rejects(
    runWithWorker(`process.on("message", () => { process.exit(3); });`),
    (error: RenderError) => {
      assert.equal(error.reason, "crashed");
      assert.equal(error.exitCode, 3);
      return true;
    },
  );
});

test("a worker that reports failure surfaces its message", async () => {
  await assert.rejects(
    runWithWorker(`
      process.on("message", () => {
        process.send({ kind: "failed", message: "composition not found" });
        process.exit(1);
      });
    `),
    (error: RenderError) => {
      assert.equal(error.reason, "error");
      assert.match(error.message, /composition not found/);
      return true;
    },
  );
});

test("a hung worker is killed at the deadline", async () => {
  await assert.rejects(
    runWithWorker(`process.on("message", () => { setInterval(() => {}, 1000); });`, {
      timeoutMs: 700,
    }),
    (error: RenderError) => {
      assert.equal(error.reason, "timeout");
      return true;
    },
  );
});

test("progress messages reach the caller", async () => {
  const seen: number[] = [];
  const dir = await mkdtemp(join(tmpdir(), "render-sandbox-test-"));
  const workerPath = join(dir, "worker.mjs");
  await writeFile(
    workerPath,
    `process.on("message", () => {
       process.send({ kind: "progress", renderedFrames: 5, totalFrames: 10 });
       process.send({ kind: "progress", renderedFrames: 10, totalFrames: 10 });
       process.send({ kind: "done", outPath: "/tmp/ok.mp4" });
       process.exit(0);
     });`,
    "utf8",
  );

  const { supervise } = await import("./supervise.ts");
  await supervise({
    workerPath,
    job: { storyboardPath: "x", outPath: "o", scenesPackageDir: "v", compositionId: "c" },
    timeoutMs: 5000,
    maxMemoryMb: 256,
    onProgress: (rendered) => seen.push(rendered),
  });

  assert.deepEqual(seen, [5, 10]);
});

test("the worker really is a separate process", async () => {
  const child = fork(fileURLToPath(new URL("./protocol.ts", import.meta.url)), {
    stdio: "ignore",
  });
  assert.notEqual(child.pid, process.pid);
  child.kill();
});
