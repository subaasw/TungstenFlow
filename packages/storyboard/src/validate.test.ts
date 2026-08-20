import assert from "node:assert/strict";
import test from "node:test";
import type { Scene, Storyboard } from "./schema.ts";
import { findProblems } from "./validate.ts";

function board(scenes: Scene[]): Storyboard {
  return {
    title: "t",
    audience: "a",
    design: { palette: "notebook", mode: "light", fillStyle: "solid", sketchiness: "natural" },
    scenes,
  };
}

const goodScene: Scene = {
  id: "intro",
  narration: "Hash tables map keys to buckets.",
  visual: { type: "title", heading: "Hash tables" },
};

test("a sound storyboard has no problems", () => {
  assert.deepEqual(findProblems(board([goodScene])), []);
});

test("flags an edge pointing at a node that does not exist", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "diagram",
          layout: "flow",
          nodes: [
            { id: "a", label: "A" },
            { id: "b", label: "B" },
          ],
          edges: [{ from: "a", to: "ghost" }],
        },
      },
    ]),
  );

  assert.equal(problems.length, 1);
  assert.match(problems[0]!, /unknown node "ghost"/);
});

test("flags duplicate scene ids", () => {
  const problems = findProblems(board([goodScene, goodScene]));
  assert.ok(problems.some((p) => /Duplicate scene id "intro"/.test(p)));
});

test("flags duplicate diagram node ids", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "diagram",
          layout: "flow",
          nodes: [
            { id: "a", label: "A" },
            { id: "a", label: "again" },
          ],
          edges: [],
        },
      },
    ]),
  );
  assert.ok(problems.some((p) => /duplicate diagram node id "a"/.test(p)));
});

test("flags a highlight past the end of the code", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "code",
          language: "ts",
          code: "line one\nline two",
          highlights: [{ fromLine: 1, toLine: 9 }],
        },
      },
    ]),
  );
  assert.ok(problems.some((p) => /only 2 lines long/.test(p)));
});

test("flags an inverted highlight range", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "code",
          language: "ts",
          code: "a\nb\nc",
          highlights: [{ fromLine: 3, toLine: 1 }],
        },
      },
    ]),
  );
  assert.ok(problems.some((p) => /fromLine 3 after toLine 1/.test(p)));
});

test("flags empty narration", () => {
  const problems = findProblems(board([{ ...goodScene, narration: "   " }]));
  assert.ok(problems.some((p) => /empty narration/.test(p)));
});

test("flags a mermaid diagram wrapped in a code fence", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: { type: "mermaid", diagram: "```mermaid\nflowchart TD\n A-->B\n```" },
      },
    ]),
  );
  assert.ok(problems.some((p) => /code fence/.test(p)));
});

test("flags mermaid source that is prose rather than a diagram", () => {
  const problems = findProblems(
    board([{ id: "s1", narration: "n", visual: { type: "mermaid", diagram: "First the request arrives" } }]),
  );
  assert.ok(problems.some((p) => /must start with one of/.test(p)));
});

test("accepts valid mermaid source", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: { type: "mermaid", diagram: "flowchart TD\n  A[Start] --> B[End]" },
      },
    ]),
  );
  assert.deepEqual(problems, []);
});

test("flags duplicate chart labels", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "chart",
          chartType: "bar",
          data: [
            { label: "a", value: 1 },
            { label: "a", value: 2 },
          ],
        },
      },
    ]),
  );
  assert.ok(problems.some((p) => /duplicate chart label "a"/.test(p)));
});

test("flags a donut chart with negative values", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "chart",
          chartType: "donut",
          data: [
            { label: "a", value: -1 },
            { label: "b", value: 2 },
          ],
        },
      },
    ]),
  );
  assert.ok(problems.some((p) => /negative values/.test(p)));
});

test("accepts a highlight ending exactly on the last line", () => {
  const problems = findProblems(
    board([
      {
        id: "s1",
        narration: "n",
        visual: {
          type: "code",
          language: "ts",
          code: "a\nb",
          highlights: [{ fromLine: 1, toLine: 2 }],
        },
      },
    ]),
  );
  assert.deepEqual(problems, []);
});
