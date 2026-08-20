import "server-only";
import { mkdir, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import {
  describeError,
  fileCache,
  generateStoryboard,
  guardProcess,
  narrate,
  withRetry,
  withTimeout,
  type TimedStoryboard,
} from "@repo/storyboard";
import { renderInSandbox, RenderError } from "@repo/render";

export type JobStage = "planning" | "narrating" | "rendering" | "done" | "failed";

export type Job = {
  id: string;
  topic: string;
  audience: string;
  voice: string;
  stage: JobStage;
  stageProgress: number;
  detail: string;
  title?: string;
  sceneCount?: number;
  sceneTypes?: string[];
  videoUrl?: string;
  error?: string;
  attempts: number;
  startedAt: number;
  finishedAt?: number;
};

const PLAN_TIMEOUT_MS = 3 * 60 * 1000;
const NARRATE_TIMEOUT_MS = 6 * 60 * 1000;
const RENDER_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_CONCURRENT = 2;
const JOB_RETENTION_MS = 6 * 60 * 60 * 1000;
const MAX_JOBS = 200;

const jobs = new Map<string, Job>();
const queue: string[] = [];
let running = 0;

const REPO_ROOT = resolve(process.cwd(), "..", "..");
const SCENES_PACKAGE_DIR = join(REPO_ROOT, "packages", "scenes");
const WORKER_PATH = join(REPO_ROOT, "packages", "render", "src", "worker.ts");
const CACHE_ROOT = join(REPO_ROOT, ".tungstenflow-cache");
const PUBLIC_DIR = join(process.cwd(), "public");
const cache = fileCache(CACHE_ROOT);

guardProcess((kind, error) => {
  console.error(`[jobs] ${kind}:`, describeError(error));
});

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function listJobs(): Job[] {
  return [...jobs.values()].sort((a, b) => b.startedAt - a.startedAt);
}

export function startJob(input: { topic: string; audience: string; voice: string }): Job {
  evictOldJobs();

  const job: Job = {
    id: randomUUID(),
    topic: input.topic,
    audience: input.audience,
    voice: input.voice,
    stage: "planning",
    stageProgress: -1,
    detail: queue.length > 0 || running >= MAX_CONCURRENT ? "Queued" : "Planning the script",
    attempts: 0,
    startedAt: Date.now(),
  };

  jobs.set(job.id, job);
  queue.push(job.id);
  drain();

  return job;
}

function drain(): void {
  while (running < MAX_CONCURRENT && queue.length > 0) {
    const id = queue.shift();
    if (!id) break;

    const job = jobs.get(id);
    if (!job || job.stage === "failed") continue;

    running++;
    update(id, { detail: "Planning the script" });

    void run(id)
      .catch((error: unknown) => {
        update(id, { stage: "failed", error: toMessage(error), finishedAt: Date.now() });
      })
      .finally(() => {
        running = Math.max(0, running - 1);
        void cleanupScratch(id);
        drain();
      });
  }
}

function update(id: string, patch: Partial<Job>): void {
  const existing = jobs.get(id);
  if (!existing) return;
  jobs.set(id, { ...existing, ...patch });
}

function toMessage(error: unknown): string {
  if (error instanceof RenderError) {
    if (error.reason === "timeout") return "Rendering took too long and was stopped. Try a shorter topic.";
    if (error.reason === "out-of-memory") return "Rendering ran out of memory. Try a shorter topic.";
    return `Rendering failed: ${error.message}`;
  }
  return describeError(error);
}

function evictOldJobs(): void {
  const cutoff = Date.now() - JOB_RETENTION_MS;

  for (const [id, job] of jobs) {
    const finished = job.stage === "done" || job.stage === "failed";
    if (finished && (job.finishedAt ?? job.startedAt) < cutoff) jobs.delete(id);
  }

  if (jobs.size <= MAX_JOBS) return;

  const removable = [...jobs.values()]
    .filter((job) => job.stage === "done" || job.stage === "failed")
    .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt));

  for (const job of removable.slice(0, jobs.size - MAX_JOBS)) jobs.delete(job.id);
}

async function cleanupScratch(id: string): Promise<void> {
  try {
    await rm(join(SCENES_PACKAGE_DIR, "public", "generated", id), { recursive: true, force: true });
    await rm(join(PUBLIC_DIR, "generated", `${id}.partial.mp4`), { force: true });
  } catch {
    return;
  }
}

async function run(id: string): Promise<void> {
  const job = jobs.get(id);
  if (!job) return;

  const storyboard = await withRetry(
    "Planning",
    () =>
      withTimeout(
        "Planning",
        PLAN_TIMEOUT_MS,
        () => generateStoryboard(job.topic, job.audience, cache),
      ),
    {
      attempts: 3,
      onRetry: (attempt, error) => {
        update(id, {
          attempts: attempt,
          detail: `Planning failed (${describeError(error).slice(0, 60)}) — retrying`,
        });
      },
    },
  );

  update(id, {
    stage: "narrating",
    stageProgress: 0,
    detail: `Recording narration for ${storyboard.scenes.length} scenes`,
    title: storyboard.title,
    sceneCount: storyboard.scenes.length,
    sceneTypes: [...new Set(storyboard.scenes.map((scene) => scene.visual.type))],
  });

  const timed: TimedStoryboard = await withRetry(
    "Narration",
    async () => {
      await rm(join(SCENES_PACKAGE_DIR, "public", "generated", id), { recursive: true, force: true });
      return await withTimeout("Narration", NARRATE_TIMEOUT_MS, () =>
        narrate(storyboard, {
          runId: id,
          scenesPackageDir: SCENES_PACKAGE_DIR,
          voice: job.voice,
          onProgress: (done, total) => {
            update(id, {
              stageProgress: done / total,
              detail: `Recording narration (${done}/${total} scenes)`,
            });
          },
        }),
      );
    },
    {
      attempts: 3,
      onRetry: (attempt) => {
        update(id, { attempts: attempt, detail: `Narration interrupted — retrying (${attempt})` });
      },
    },
  );

  update(id, { stage: "rendering", stageProgress: 0, detail: "Rendering frames" });

  const outputDir = join(PUBLIC_DIR, "generated");
  await mkdir(outputDir, { recursive: true });

  const tempPath = join(outputDir, `${id}.partial.mp4`);
  const finalPath = join(outputDir, `${id}.mp4`);

  await renderInSandbox({
    storyboardPath: join(SCENES_PACKAGE_DIR, "public", "generated", id, "storyboard.json"),
    outPath: tempPath,
    scenesPackageDir: SCENES_PACKAGE_DIR,
    compositionId: "Storyboard",
    workerPath: WORKER_PATH,
    timeoutMs: RENDER_TIMEOUT_MS,
    onProgress: (rendered, total) => {
      update(id, {
        stageProgress: total > 0 ? rendered / total : 0,
        detail: `Rendering frames (${rendered}/${total})`,
      });
    },
  });

  await rename(tempPath, finalPath);

  update(id, {
    stage: "done",
    stageProgress: 1,
    detail: "Ready",
    title: timed.title,
    videoUrl: `/generated/${id}.mp4`,
    finishedAt: Date.now(),
  });
}
