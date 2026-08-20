import assert from "node:assert/strict";
import test from "node:test";
import { storyboardSchema, visualSchema } from "./schema.ts";

test("accepts each visual type", () => {
  const visuals = [
    { type: "title", heading: "Hash tables" },
    {
      type: "diagram",
      layout: "flow",
      nodes: [
        { id: "k", label: "key" },
        { id: "b", label: "bucket" },
      ],
      edges: [{ from: "k", to: "b", label: "hash()" }],
    },
    { type: "bullets", items: [{ text: "O(1) average", emphasis: "underline" }] },
    { type: "code", language: "ts", code: "const m = new Map()", highlights: [{ fromLine: 1, toLine: 1 }] },
    {
      type: "chart",
      chartType: "bar",
      data: [
        { label: "naive", value: 120 },
        { label: "tuned", value: 12 },
      ],
      yLabel: "ms",
    },
    { type: "mermaid", diagram: "flowchart TD\n  A --> B" },
    { type: "custom", commands: [{ op: "rect", x: 0, y: 0, w: 10, h: 10 }] },
  ];

  for (const visual of visuals) {
    assert.equal(visualSchema.safeParse(visual).success, true, `failed: ${visual.type}`);
  }
});

test("rejects an unknown visual type", () => {
  assert.equal(visualSchema.safeParse({ type: "hologram" }).success, false);
});

test("rejects an unknown draw op", () => {
  const result = visualSchema.safeParse({
    type: "custom",
    commands: [{ op: "summonDemon", x: 0 }],
  });
  assert.equal(result.success, false);
});

test("rejects a bullets item with an invalid emphasis", () => {
  const result = visualSchema.safeParse({
    type: "bullets",
    items: [{ text: "hi", emphasis: "glitter" }],
  });
  assert.equal(result.success, false);
});

test("rejects a storyboard with no scenes", () => {
  const result = storyboardSchema.safeParse({ title: "t", audience: "a", design: { palette: "notebook", mode: "light", fillStyle: "solid", sketchiness: "natural" }, scenes: [] });
  assert.equal(result.success, false);
});

test("accepts a minimal well-formed storyboard", () => {
  const result = storyboardSchema.safeParse({
    title: "Hash tables",
    audience: "second-year CS student",
    design: { palette: "notebook", mode: "light", fillStyle: "solid", sketchiness: "natural" },
    scenes: [
      { id: "intro", narration: "Hash tables map keys to buckets.", visual: { type: "title", heading: "Hash tables" } },
    ],
  });
  assert.equal(result.success, true);
});
