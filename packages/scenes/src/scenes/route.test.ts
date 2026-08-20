import assert from "node:assert/strict";
import test from "node:test";
import { centreOf, parallelIndices, routeEdge, trimToBoundary } from "./route.ts";

const box = { x: 0, y: 0, width: 200, height: 100 };

test("an edge stops at the node boundary, not its centre", () => {
  const point = trimToBoundary(box, { x: 500, y: 50 }, "rect");
  assert.ok(point.x > 100, "should be to the right of centre");
  assert.ok(point.x <= 200 + 12, "should sit on the right edge, not beyond");
});

test("a diamond is trimmed to its slanted face, tighter than a rect", () => {
  const towards = { x: 400, y: -300 };
  const rect = trimToBoundary(box, towards, "rect");
  const diamond = trimToBoundary(box, towards, "diamond");
  const distance = (p: { x: number; y: number }) =>
    Math.hypot(p.x - centreOf(box).x, p.y - centreOf(box).y);

  assert.ok(distance(diamond) < distance(rect));
});

test("a clear path between two nodes stays straight", () => {
  const { path } = routeEdge({ x: 0, y: 0 }, { x: 400, y: 0 }, []);
  const control = /Q\s*([-\d.]+)\s+([-\d.]+)/.exec(path);

  assert.ok(control);
  assert.equal(Number(control?.[2]), 0);
});

test("a path bows away when a node blocks the straight line", () => {
  const obstacle = { x: 180, y: -50, width: 100, height: 100 };
  const { path } = routeEdge({ x: 0, y: 0 }, { x: 460, y: 0 }, [obstacle]);
  const control = /Q\s*([-\d.]+)\s+([-\d.]+)/.exec(path);

  assert.ok(control);
  assert.ok(Math.abs(Number(control?.[2])) > 40, "control point should be pushed off the line");
});

test("parallel edges between the same pair fan out", () => {
  const offsets = parallelIndices([
    { from: "a", to: "b" },
    { from: "a", to: "b" },
    { from: "a", to: "b" },
  ]);

  assert.equal(offsets[0], 0);
  assert.notEqual(offsets[1], offsets[2]);
  assert.ok(offsets.every((value) => typeof value === "number"));
});

test("unrelated edges are not treated as parallel", () => {
  const offsets = parallelIndices([
    { from: "a", to: "b" },
    { from: "c", to: "d" },
  ]);

  assert.deepEqual(offsets, [0, 0]);
});

test("the reported midpoint lies on the curve, not the chord", () => {
  const { mid } = routeEdge({ x: 0, y: 0 }, { x: 400, y: 0 }, [
    { x: 180, y: -50, width: 100, height: 100 },
  ]);

  assert.notEqual(mid.y, 0);
});
