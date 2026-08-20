import assert from "node:assert/strict";
import test from "node:test";
import { SYSTEM_PROMPT } from "./generate.ts";

test("prompt contains the literal word 'json'", () => {
  assert.match(SYSTEM_PROMPT, /json/i);
});

test("prompt inlines the storyboard schema", () => {
  for (const visualType of ["title", "diagram", "bullets", "code", "chart", "mermaid", "custom"]) {
    assert.ok(
      SYSTEM_PROMPT.includes(`"${visualType}"`),
      `visual type "${visualType}" missing from the prompt schema`,
    );
  }
  for (const field of ["heading", "narration", "audience", "scenes"]) {
    assert.ok(SYSTEM_PROMPT.includes(field), `field "${field}" missing from the prompt schema`);
  }
});
