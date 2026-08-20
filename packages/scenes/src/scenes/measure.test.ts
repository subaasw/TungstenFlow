import assert from "node:assert/strict";
import { test } from "node:test";
import { fitLabel, textWidth, wrapText } from "./measure.ts";

const FONT = "cursive";

test("width grows with length and with size", () => {
  assert.ok(textWidth("aaaa", 30, FONT) > textWidth("aa", 30, FONT));
  assert.ok(textWidth("aa", 40, FONT) > textWidth("aa", 20, FONT));
});

test("short text stays on one line", () => {
  assert.deepEqual(wrapText("Load balancer", 30, FONT, 600, 3), ["Load balancer"]);
});

test("long text wraps instead of being cut", () => {
  const lines = wrapText("the quick brown fox jumps over the lazy dog", 30, FONT, 200, 3);

  assert.ok(lines.length > 1);
  assert.ok(lines.length <= 3);
  for (const line of lines) {
    assert.ok(textWidth(line, 30, FONT) <= 200 || !line.includes(" "));
  }
});

test("overflow past the line budget is ellipsised, not silently dropped", () => {
  const lines = wrapText("alpha beta gamma delta epsilon zeta eta theta iota", 30, FONT, 120, 2);

  assert.equal(lines.length, 2);
  assert.ok(lines[1]!.endsWith("…"));
});

test("empty text does not throw", () => {
  assert.deepEqual(wrapText("   ", 30, FONT, 200, 3), [""]);
});

test("fitLabel shrinks the font before it resorts to ellipsis", () => {
  const long = fitLabel("Distributed message queue broker", FONT, {
    maxWidth: 300,
    minWidth: 200,
    maxLines: 3,
  });

  assert.ok(long.fontSize <= 30);
  assert.ok(long.fontSize >= 18);
  assert.ok(long.width >= 200);
  assert.ok(long.lines.length <= 3);
});

test("fitLabel respects the minimum width for tiny labels", () => {
  const small = fitLabel("DB", FONT, { maxWidth: 300, minWidth: 200, maxLines: 3 });

  assert.equal(small.width, 200);
  assert.deepEqual(small.lines, ["DB"]);
});

test("reported height matches the line count", () => {
  const label = fitLabel("one two three four five six", FONT, {
    maxWidth: 150,
    minWidth: 100,
    maxLines: 3,
  });

  assert.equal(label.height, Math.ceil(label.lines.length * label.fontSize * 1.24));
});
