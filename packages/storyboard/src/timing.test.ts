import assert from "node:assert/strict";
import test from "node:test";
import {
  audioDurationSeconds,
  durationInFrames,
  parseWordTimings,
  ticksToSeconds,
} from "./timing.ts";

const REAL_METADATA = JSON.stringify({
  Metadata: [
    {
      Type: "WordBoundary",
      Data: { Offset: 1000000, Duration: 3125000, text: { Text: "Keys", Length: 4 } },
    },
    {
      Type: "WordBoundary",
      Data: { Offset: 4125000, Duration: 2000000, text: { Text: "map", Length: 3 } },
    },
    {
      Type: "WordBoundary",
      Data: { Offset: 8375000, Duration: 6125000, text: { Text: "buckets", Length: 7 } },
    },
  ],
});

test("converts 100-nanosecond ticks to seconds", () => {
  assert.equal(ticksToSeconds(10_000_000), 1);
});

test("parses word timings from real edge-tts metadata", () => {
  const timings = parseWordTimings(REAL_METADATA);

  assert.equal(timings.length, 3);
  assert.deepEqual(timings[0], { text: "Keys", startSec: 0.1, endSec: 0.4125 });
  assert.equal(timings.at(-1)!.text, "buckets");
});

test("skips non-word events", () => {
  const withSessionEnd = JSON.stringify({
    Metadata: [
      { Type: "SessionEnd", Data: {} },
      {
        Type: "WordBoundary",
        Data: { Offset: 0, Duration: 10_000_000, text: { Text: "hi" } },
      },
    ],
  });

  assert.deepEqual(parseWordTimings(withSessionEnd), [
    { text: "hi", startSec: 0, endSec: 1 },
  ]);
});

test("throws on unreadable metadata rather than reporting zero words", () => {
  assert.throws(() => parseWordTimings("not json"), /not valid JSON/);
  assert.throws(() => parseWordTimings('{"nope":1}'), /missing its Metadata array/);
});

test("duration is where the last word ends", () => {
  assert.equal(audioDurationSeconds(parseWordTimings(REAL_METADATA)), 1.45);
});

test("duration of no words is zero", () => {
  assert.equal(audioDurationSeconds([]), 0);
});

test("frame count rounds up so audio is never clipped", () => {
  assert.equal(durationInFrames(1.45, 30), 62);
  assert.equal(durationInFrames(2, 30, 0), 60);
  assert.equal(durationInFrames(2.001, 30, 0), 61);
});

test("a scene is always at least one frame long", () => {
  assert.equal(durationInFrames(0, 30, 0), 1);
});
