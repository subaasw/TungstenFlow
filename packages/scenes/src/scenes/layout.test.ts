import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, type Size } from "./layout.ts";
import type { Rect } from "./route.ts";

const varied: Size[] = [
  { width: 220, height: 110 },
  { width: 380, height: 150 },
  { width: 260, height: 110 },
  { width: 300, height: 190 },
];

function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
  );
}

for (const kind of ["flow", "row", "column", "hierarchy", "radial"] as const) {
  test(`${kind} produces no overlapping nodes`, () => {
    const ids = ["a", "b", "c", "d"];
    const edges = [
      { from: "a", to: "b" },
      { from: "a", to: "c" },
      { from: "b", to: "d" },
    ];
    const rects = arrange(kind, varied, edges, ids);

    assert.equal(rects.length, varied.length);
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        assert.equal(overlaps(rects[i]!, rects[j]!), false, `${kind}: ${i} overlaps ${j}`);
      }
    }
  });
}

test("nodes on the same rank share a width", () => {
  const ids = ["a", "b", "c", "d"];
  const edges = [
    { from: "a", to: "b" },
    { from: "a", to: "c" },
  ];
  const rects = arrange("hierarchy", varied, edges, ids);

  const byRow = new Map<number, number[]>();
  rects.forEach((rect) => byRow.set(rect.y, [...(byRow.get(rect.y) ?? []), rect.width]));

  for (const widths of byRow.values()) {
    assert.equal(new Set(widths).size, 1, "a rank mixes widths");
  }
});

test("ranks are vertically centred around the origin", () => {
  const rects = arrange("flow", varied, [], ["a", "b", "c", "d"]);
  const top = Math.min(...rects.map((r) => r.y));
  const bottom = Math.max(...rects.map((r) => r.y + r.height));

  assert.ok(Math.abs(top + bottom) < 1, `not centred: ${top} ${bottom}`);
});

test("a single node lands at the origin", () => {
  const [only] = arrange("flow", [{ width: 240, height: 120 }], [], ["a"]);

  assert.deepEqual(only, { x: -120, y: -60, width: 240, height: 120 });
});
