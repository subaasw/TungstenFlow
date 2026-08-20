import assert from "node:assert/strict";
import { test } from "node:test";
import { roundedPath, routeGraph, type Point, type Rect } from "./route.ts";

const rects: Record<string, Rect> = {
  a: { x: 0, y: 0, width: 260, height: 140 },
  b: { x: 0, y: 400, width: 260, height: 140 },
  c: { x: 520, y: 200, width: 260, height: 140 },
  blocker: { x: 0, y: 200, width: 260, height: 140 },
};

function insideAny(point: Point, boxes: Rect[], slack: number): boolean {
  return boxes.some(
    (r) =>
      point.x > r.x - slack &&
      point.x < r.x + r.width + slack &&
      point.y > r.y - slack &&
      point.y < r.y + r.height + slack,
  );
}

function samples(points: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
    for (let s = 1; s < steps; s++) {
      out.push({ x: a.x + ((b.x - a.x) * s) / steps, y: a.y + ((b.y - a.y) * s) / steps });
    }
  }
  return out;
}

test("routed edges never cross a node", () => {
  const routes = routeGraph(rects, [{ from: "a", to: "b" }]);
  const obstacles = [rects.blocker!];

  for (const point of samples(routes[0]!.points)) {
    assert.equal(insideAny(point, obstacles, 0), false, `crossed at ${point.x},${point.y}`);
  }
});

test("every segment is axis aligned", () => {
  const routes = routeGraph(rects, [
    { from: "a", to: "b" },
    { from: "a", to: "c" },
  ]);

  for (const route of routes) {
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1]!;
      const b = route.points[i]!;
      assert.ok(a.x === b.x || a.y === b.y, "segment is neither horizontal nor vertical");
    }
  }
});

test("A->B and B->A do not collapse onto the same path", () => {
  const pair: Record<string, Rect> = { a: rects.a!, b: rects.b! };
  const [ab, ba] = routeGraph(pair, [
    { from: "a", to: "b" },
    { from: "b", to: "a" },
  ]);

  assert.notEqual(ab!.path, ba!.path);
});

test("parallel edges between the same pair get distinct ports", () => {
  const pair: Record<string, Rect> = { a: rects.a!, b: rects.b! };
  const [one, two] = routeGraph(pair, [
    { from: "a", to: "b" },
    { from: "a", to: "b" },
  ]);

  assert.notEqual(one!.points[0]!.x, two!.points[0]!.x);
});

test("arrow angle matches the final segment", () => {
  const routes = routeGraph(rects, [{ from: "a", to: "b" }]);
  const route = routes[0]!;
  const tail = route.points[route.points.length - 1]!;
  const before = route.points[route.points.length - 2]!;

  assert.equal(route.angle, Math.atan2(tail.y - before.y, tail.x - before.x));
  assert.deepEqual(route.end, tail);
});

test("endpoints touch the node border without entering it", () => {
  const route = routeGraph(rects, [{ from: "a", to: "c" }])[0]!;
  const ends = [route.points[0]!, route.points[route.points.length - 1]!];

  for (const point of ends) {
    assert.equal(insideAny(point, [rects.a!, rects.c!], -1), false, "endpoint is inside a node");
    assert.equal(insideAny(point, [rects.a!, rects.c!], 8), true, "endpoint floats away from node");
  }
});

test("the arrow lands perpendicular to the side it enters", () => {
  const route = routeGraph(rects, [{ from: "a", to: "b" }])[0]!;
  const tail = route.points[route.points.length - 1]!;
  const before = route.points[route.points.length - 2]!;

  assert.equal(tail.x, before.x, "final approach into a top/bottom port is not vertical");
  assert.ok(Math.abs(tail.y - rects.b!.y) <= 8, "arrow does not reach the node edge");
});

test("corner radius never exceeds half the shorter adjacent segment", () => {
  const path = roundedPath(
    [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 200 },
    ],
    12,
  );

  const numbers = [...path.matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
  assert.ok(numbers.every((n) => Number.isFinite(n)));
  assert.match(path, /^M 0 0 L 5 0 Q 10 0 10 5 L 10 200$/);
});

test("a straight shot stays a single segment", () => {
  const pair: Record<string, Rect> = {
    a: { x: 0, y: 0, width: 200, height: 100 },
    b: { x: 0, y: 300, width: 200, height: 100 },
  };
  const route = routeGraph(pair, [{ from: "a", to: "b" }])[0]!;

  assert.equal(route.points.length, 2);
});
