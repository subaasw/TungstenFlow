import assert from "node:assert/strict";
import test from "node:test";
import { fitViewBox, truncate, unionBox } from "./fit.ts";

test("a union box covers every input box", () => {
  const box = unionBox([
    { x: 0, y: 0, width: 100, height: 50 },
    { x: 200, y: 80, width: 100, height: 50 },
  ]);

  assert.deepEqual(box, { x: 0, y: 0, width: 300, height: 130 });
});

test("an empty union is still a usable box", () => {
  const box = unionBox([]);
  assert.ok(box.width > 0 && box.height > 0);
});

test("oversized content is scaled down to fit the frame", () => {
  const viewBox = fitViewBox(
    { x: 0, y: 0, width: 6000, height: 3000 },
    { width: 1920, height: 1080 },
  );

  const [, , viewWidth] = viewBox.split(" ").map(Number);
  assert.ok(viewWidth !== undefined && viewWidth > 1920);
});

test("small content is never blown up past its own size", () => {
  const viewBox = fitViewBox(
    { x: 0, y: 0, width: 200, height: 100 },
    { width: 1920, height: 1080 },
  );

  const [, , viewWidth] = viewBox.split(" ").map(Number);
  assert.equal(viewWidth, 1920);
});

test("long labels are truncated with an ellipsis", () => {
  assert.equal(truncate("short", 10), "short");
  assert.equal(truncate("a considerably longer label", 10), "a conside…");
  assert.equal(truncate("exactlyten", 10), "exactlyten");
});
