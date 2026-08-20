import assert from "node:assert/strict";
import test from "node:test";
import { systemPrompt } from "./generate.ts";

const SYSTEM_PROMPT = systemPrompt();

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

test("the word budget scales with the requested length", () => {
  assert.match(systemPrompt(2), /300 words/);
  assert.match(systemPrompt(5), /750 words/);
});

test("scene range widens with length and stays inside the schema cap", () => {
  assert.match(systemPrompt(2), /10-18 scenes/);
  assert.match(systemPrompt(5), /25-40 scenes/);
});

test("the prompt no longer asks for one-sentence scenes", () => {
  assert.doesNotMatch(systemPrompt(), /1-2 short sentences/);
  assert.match(systemPrompt(), /2-4 sentences/);
});
