# TungstenFlow

A platform for closing the gap between what's taught in academia and what industry
actually expects — by turning a topic into a generated explainer video automatically.

The pipeline takes a prompt, has an LLM plan a scene-by-scene storyboard, and renders
it with Remotion using a hand-drawn visual style (rough.js and friends), so producing
teaching material doesn't require a video team.

## Quick start

```bash
pnpm install
cp .env.example .env      # add DEEPSEEK_API_KEY
pnpm dev                  # http://localhost:3000
```

Type a topic, pick the audience and a narrator voice, press Generate. The script, scenes,
narration, and video are all produced for you; progress is shown stage by stage and the
finished mp4 plays in the page.

## Status

All four sub-projects are built.

| # | Sub-project | State |
|---|---|---|
| 1 | LLM provider layer with DeepSeek→NVIDIA failover (`packages/ai`) | **Done** |
| 2 | Storyboard generation + narration (`packages/storyboard`) | **Done** |
| 3 | Remotion scene components + sandboxed render worker (`packages/render`) | **Done** |
| 4 | Web frontend driving the whole pipeline (`apps/web`) | **Done** |

Design docs live in `docs/superpowers/specs/`.

## Layout

```
apps/
  web/        @repo/web        — Next.js UI + automation API
packages/
  ai/         @repo/ai         — LLM access: DeepSeek primary, NVIDIA NIM fallback
  storyboard/ @repo/storyboard — prompt → scene schema → narration audio → timings
  scenes/     @repo/scenes     — Remotion scene components (rough.js, shiki, mermaid)
  render/     @repo/render     — sandboxed render worker, isolates Chromium from the app
```

Each package owns its own `tsconfig.json` and ESLint config. There are deliberately no
shared config packages — with three packages using three different toolchains (Next.js,
Remotion, plain Node), the indirection cost more than it saved.

## Setup

Requires Node >= 18 (developed on 24) and pnpm 11.

```bash
pnpm install
cp .env.example .env   # then fill in your API keys
```

`DEEPSEEK_API_KEY` is required. `NVIDIA_API_KEY` is only needed for the fallback path
to work — the primary path runs without it.

## Commands

Run from the repo root:

```bash
pnpm dev           # the Next.js app (there is no Remotion Studio)
pnpm build
pnpm test
pnpm lint
pnpm check-types
```

Scope to one package with turbo's filter, e.g. `pnpm test --filter=@repo/ai`.

## Using the LLM layer

`@repo/ai` exports a normal AI SDK model, so every AI SDK function works with it —
`generateText`, `streamText`, `generateObject`, tool calling, and so on. Requests go to
DeepSeek and automatically retry against NVIDIA NIM if DeepSeek fails.

```ts
import { generateObject } from "ai";
import { getModel } from "@repo/ai";

const { object } = await generateObject({
  model: getModel(),
  schema: storyboardSchema,
  prompt: "Explain hash tables for a second-year CS student",
});
```

DeepSeek is the primary because NVIDIA's free tier caps at 40 requests/minute — too
tight to sit in front of the pipeline, but fine as a safety net.

Failover covers request failures (auth, rate limit, server errors, timeouts). It does
not retry a stream that fails *after* it has started delivering text, since replaying
would duplicate output the caller already received.

## The frontend

`apps/web` is the only UI. One page: a topic box, an audience field, a narrator picker, and
a live progress readout while the script, voice, and video are produced. There is no editor,
timeline, or composition view — the pipeline is the product.

- `POST /api/videos` validates the input and starts a job, returning its id.
- `GET /api/videos/[id]` returns job state; the page polls it once a second.
- `lib/jobs.ts` runs `generateStoryboard` → `narrate` → `renderInSandbox`.

Jobs live in an in-memory map, so they are lost on restart and are not shared between
instances. That needs replacing before this runs anywhere multi-instance.

## Generating a storyboard

`@repo/storyboard` turns a topic into render-ready scene data plus narration audio.

```ts
import { generateStoryboard, narrate } from "@repo/storyboard";

const storyboard = await generateStoryboard("hash tables", "second-year CS student");
const timed = await narrate(storyboard, {
  runId: "run-001",
  scenesPackageDir: "packages/scenes",
});
```

This writes `packages/scenes/public/generated/<runId>/` containing one mp3 per scene and a
`storyboard.json`. Narration uses edge-tts, which is free and needs no API key.

Scene durations are measured from the synthesised audio, never guessed by the model — an
LLM's time estimates drift out of sync with the visuals, and the error compounds across a
video. The same metadata yields word-level caption timings.

Scenes come in seven visual types: `title`, `diagram`, `bullets`, `code`, `chart`,
`mermaid`, and `custom`. `custom` is the escape hatch and carries rough.js primitives as
*data* (`rect`, `ellipse`, `line`, `path`, `text`), so the renderer never compiles or
executes model-written code.

## Rendering

Rendering happens in a child process, so a Chromium crash, a memory blow-up, or a hung
render fails the job instead of the app.

Pass `workerPath` explicitly when calling from a bundled app. Next's bundler rewrites both
`new URL("./worker.ts", import.meta.url)` and `createRequire(...).resolve(...)` into paths
inside `.next`, where the worker loads as CommonJS and dies on its first `import`.
`serverExternalPackages` does not prevent this for symlinked workspace packages. A path
built at runtime with `path.join` is invisible to the bundler and works.

```ts
import { renderInSandbox } from "@repo/render";

const mp4 = await renderInSandbox({
  storyboardPath: "packages/scenes/public/generated/run-001/storyboard.json",
  outPath: "out.mp4",
  scenesPackageDir: "packages/scenes",
  compositionId: "Storyboard",
  onProgress: (done, total) => console.log(`${done}/${total}`),
});
```

Failures arrive as a `RenderError` with a `reason` of `timeout`, `out-of-memory`,
`crashed`, or `error`. The worker gets its own heap cap and is killed if it overruns.

### Automation

```bash
# one video
curl -X POST localhost:3000/api/videos -H 'Content-Type: application/json' \
  -d '{"topic":"how database indexes work","audience":"a bootcamp student"}'

# a whole curriculum in one call (up to 50)
curl -X POST localhost:3000/api/videos/batch -H 'Content-Type: application/json' \
  -d '{"audience":"a bootcamp student","items":["hash tables","B-trees","query planning"]}'

# progress across every job
curl localhost:3000/api/videos/status
```

A batch is partially successful: valid topics queue, invalid ones return in `rejected` with a
reason. At most two videos render at once; the rest wait in a queue.

Failures heal where healing helps: rate limits, 5xx, and dropped connections retry with backoff,
while a bad API key or an invalid storyboard fails immediately rather than burning three
attempts. Every stage has a timeout, and the process survives unhandled rejections.

There is no Remotion Studio — the pipeline is fully automated. `pnpm --filter=@repo/render render:sample` renders the built-in sample storyboard — one
scene of every visual type — as a smoke test.

### Which library draws what

| Scene | Library |
|---|---|
| `title`, `diagram`, `bullets`, `chart` | `roughjs`, seeded per shape |
| `code` | `shiki` for syntax colours, `roughjs` for the highlight box |
| `mermaid` | `mermaid` for layout only; redrawn with seeded `roughjs` |
| `custom` | `roughjs`, plus `perfect-freehand` for tapered pen strokes |

Every rough.js shape is drawn with a **fixed seed derived from its content**. Unseeded,
rough.js re-randomises its sketchy strokes on every call, so shapes visibly shiver from
frame to frame. Seeding per shape holds each one still while keeping them distinct.

`rough-notation` and `rough-viz` are intentionally unused, despite fitting the aesthetic:
both draw on wall-clock time with unseeded randomness, which neither survives Remotion's
frame-seeking nor allows a reveal synced to narration. The same shapes drawn with seeded
rough.js give a deterministic render *and* animation control. `konva`, `fabric`, `paper`,
and `excalidraw` are likewise unused — they are imperative canvas engines, while Remotion
renders React to DOM and SVG, which roughjs already targets.
