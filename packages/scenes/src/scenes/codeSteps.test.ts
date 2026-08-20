import assert from "node:assert/strict";
import { test } from "node:test";
import { diffLines, ease, stepAt } from "./codeSteps.ts";

test("unchanged lines are retained, not re-added", () => {
  const states = diffLines(["a", "b"], ["a", "b"]);

  assert.equal(states.length, 2);
  for (const state of states) {
    assert.notEqual(state.from, null);
    assert.notEqual(state.to, null);
  }
});

test("an inserted line shifts the ones below it instead of replacing them", () => {
  const states = diffLines(["a", "b"], ["a", "x", "b"]);

  const b = states.find((s) => s.text === "b")!;
  assert.equal(b.from, 1);
  assert.equal(b.to, 2);

  const x = states.find((s) => s.text === "x")!;
  assert.equal(x.from, null);
  assert.equal(x.to, 1);
});

test("a removed line leaves with no destination", () => {
  const gone = diffLines(["a", "b"], ["a"]).find((s) => s.text === "b")!;

  assert.equal(gone.from, 1);
  assert.equal(gone.to, null);
});

test("duplicate lines are matched one-to-one", () => {
  const states = diffLines(["a", "a"], ["a"]);
  const arriving = states.filter((s) => s.to !== null);

  assert.equal(arriving.length, 1);
});

test("blank lines never anchor a match", () => {
  const states = diffLines(["", "a"], ["a", ""]);
  const blank = states.find((s) => s.text === "" && s.from === 0)!;

  assert.equal(blank.to, null);
});

test("stepAt walks each transition in order and never overruns", () => {
  const steps = ["one", "two", "three"];

  assert.deepEqual(stepAt(steps, 0), { index: 0, local: 0 });
  assert.equal(stepAt(steps, 0.5).index, 1);
  assert.equal(stepAt(steps, 1).index, 1);
  assert.ok(stepAt(steps, 1).local < 1);
});

test("stepAt tolerates a single snapshot", () => {
  assert.deepEqual(stepAt(["only"], 0.7), { index: 0, local: 0.7 });
});

test("ease is pinned at both ends", () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.ok(ease(0.5) > 0.4 && ease(0.5) < 0.6);
});
