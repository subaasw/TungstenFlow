import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { cacheKey, fileCache, memoryCache, summarizeCache } from "./cache.ts";

test("a key is stable regardless of field order", () => {
  assert.equal(
    cacheKey({ topic: "hash tables", audience: "students" }),
    cacheKey({ audience: "students", topic: "hash tables" }),
  );
});

test("different content produces a different key", () => {
  assert.notEqual(cacheKey({ topic: "a" }), cacheKey({ topic: "b" }));
});

test("a miss returns undefined rather than throwing", async () => {
  const store = memoryCache();
  assert.equal(await store.get("storyboards", "absent"), undefined);
});

test("a value round-trips through the file cache", async () => {
  const root = await mkdtemp(join(tmpdir(), "tf-cache-"));
  try {
    const store = fileCache(root);
    const value = { title: "Hash tables", scenes: [{ id: "intro" }] };

    await store.set("storyboards", "abc", value);
    assert.deepEqual(await store.get("storyboards", "abc"), value);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a corrupt entry reads as a miss instead of crashing", async () => {
  const root = await mkdtemp(join(tmpdir(), "tf-cache-"));
  try {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(join(root, "storyboards"), { recursive: true });
    await writeFile(join(root, "storyboards", "bad.json"), "{not json", "utf8");

    assert.equal(await fileCache(root).get("storyboards", "bad"), undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the cache can be listed for inspection", async () => {
  const root = await mkdtemp(join(tmpdir(), "tf-cache-"));
  try {
    const store = fileCache(root);
    await store.set("storyboards", "one", { a: 1 });
    await store.set("layouts", "two", { b: 2 });

    const entries = await summarizeCache(root);
    assert.equal(entries.length, 2);
    assert.deepEqual(
      entries.map((e) => e.namespace).sort(),
      ["layouts", "storyboards"],
    );
    assert.ok(entries.every((e) => e.bytes > 0));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("listing a cache that does not exist yet returns nothing", async () => {
  assert.deepEqual(await summarizeCache("/nonexistent/tf-cache"), []);
});
