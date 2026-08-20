import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlToText, parseSerp, research, researchPrompt } from "./research.ts";

test("parseSerp pulls organic results and drops incomplete rows", () => {
  const sources = parseSerp(
    JSON.stringify({
      organic: [
        { title: "A", link: "https://a.test", description: "first" },
        { title: "", link: "https://b.test", description: "no title" },
        { title: "C", description: "no link" },
        { title: "D", link: "https://d.test" },
      ],
    }),
  );

  assert.equal(sources.length, 2);
  assert.deepEqual(sources[0], { title: "A", url: "https://a.test", snippet: "first" });
  assert.equal(sources[1]!.snippet, "");
});

test("parseSerp survives malformed payloads", () => {
  assert.deepEqual(parseSerp("not json"), []);
  assert.deepEqual(parseSerp("{}"), []);
  assert.deepEqual(parseSerp(JSON.stringify({ organic: "nope" })), []);
});

test("htmlToText strips scripts, styles, tags and entities", () => {
  const text = htmlToText(
    "<style>.a{color:red}</style><script>evil()</script><p>Hello&nbsp;&amp; <b>world</b></p>",
  );

  assert.equal(text, "Hello & world");
  assert.doesNotMatch(text, /evil|color:red/);
});

test("researchPrompt is empty when there is nothing to ground on", () => {
  assert.equal(researchPrompt(null), "");
  assert.equal(researchPrompt({ sources: [], notes: [] }), "");
});

test("researchPrompt numbers sources and forbids invention", () => {
  const prompt = researchPrompt({
    sources: [{ title: "Spec", url: "https://spec.test", snippet: "detail" }],
    notes: ["Spec: body text"],
  });

  assert.match(prompt, /\[1\] Spec — https:\/\/spec\.test/);
  assert.match(prompt, /Do not invent statistics/);
  assert.match(prompt, /Page extracts:/);
});

test("research is a no-op without credentials", async () => {
  const previous = process.env.BRIGHTDATA_API_KEY;
  delete process.env.BRIGHTDATA_API_KEY;

  try {
    assert.equal(await research("anything"), null);
  } finally {
    if (previous !== undefined) process.env.BRIGHTDATA_API_KEY = previous;
  }
});

test("research returns null rather than throwing when the API fails", async () => {
  const previous = process.env.BRIGHTDATA_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.BRIGHTDATA_API_KEY = "test-key";
  globalThis.fetch = (() => Promise.resolve(new Response("boom", { status: 500 }))) as never;

  try {
    assert.equal(await research("anything"), null);
  } finally {
    globalThis.fetch = originalFetch;
    if (previous === undefined) delete process.env.BRIGHTDATA_API_KEY;
    else process.env.BRIGHTDATA_API_KEY = previous;
  }
});

test("research collects sources and page extracts", async () => {
  const previous = process.env.BRIGHTDATA_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.BRIGHTDATA_API_KEY = "test-key";

  globalThis.fetch = ((_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { url: string };
    if (body.url.includes("google.com/search")) {
      return Promise.resolve(
        new Response(
          JSON.stringify({
            organic: [{ title: "Doc", link: "https://doc.test", description: "s" }],
          }),
        ),
      );
    }
    return Promise.resolve(new Response("<p>body <b>text</b></p>"));
  }) as never;

  try {
    const result = await research("topic", undefined, 1);

    assert.equal(result?.sources.length, 1);
    assert.equal(result?.sources[0]!.url, "https://doc.test");
    assert.deepEqual(result?.notes, ["Doc: body text"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (previous === undefined) delete process.env.BRIGHTDATA_API_KEY;
    else process.env.BRIGHTDATA_API_KEY = previous;
  }
});
