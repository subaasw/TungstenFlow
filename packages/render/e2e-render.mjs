import { writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { renderInSandbox } from "./src/index.ts";
import { sampleStoryboard } from "../scenes/src/sampleStoryboard.ts";

const scenesPackageDir = resolve("../scenes");
const dir = resolve("/tmp/render-e2e");
await mkdir(dir, { recursive: true });

const storyboardPath = join(dir, "storyboard.json");
await writeFile(storyboardPath, JSON.stringify(sampleStoryboard, null, 2), "utf8");

const t0 = Date.now();
let lastPct = -1;

try {
  const out = await renderInSandbox({
    storyboardPath,
    outPath: join(dir, "out.mp4"),
    scenesPackageDir,
    compositionId: "Storyboard",
    timeoutMs: 9 * 60 * 1000,
    onProgress: (rendered, total) => {
      const pct = Math.floor((rendered / total) * 100);
      if (pct >= lastPct + 25) {
        lastPct = pct;
        console.log(`progress ${pct}% (${rendered}/${total})`);
      }
    },
  });
  console.log(`RENDER_OK ${out} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} catch (error) {
  console.log(`RENDER_FAILED reason=${error.reason ?? "?"} message=${String(error.message).slice(0, 500)}`);
  process.exitCode = 1;
}
