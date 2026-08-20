import { cacheKey, type CacheStore } from "./cache.ts";

export type Source = { title: string; url: string; snippet: string };
export type Research = { sources: Source[]; notes: string[] };

const ENDPOINT = "https://api.brightdata.com/request";
const PAGE_BUDGET = 2400;
const TIMEOUT_MS = 20000;

function credentials() {
  const key = process.env.BRIGHTDATA_API_KEY;
  if (!key) return null;

  return {
    key,
    serpZone: process.env.BRIGHTDATA_SERP_ZONE ?? "serp_api1",
    unlockerZone: process.env.BRIGHTDATA_UNLOCKER_ZONE ?? "web_unlocker1",
  };
}

async function request(key: string, zone: string, url: string, format: "raw" | "json") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ zone, url, format }),
      signal: controller.signal,
    });

    if (!response.ok) throw new Error(`bright data ${zone}: ${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

export function parseSerp(payload: string): Source[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return [];
  }

  const organic = (parsed as { organic?: unknown })?.organic;
  if (!Array.isArray(organic)) return [];

  return organic
    .map((entry) => {
      const row = entry as { title?: unknown; link?: unknown; description?: unknown };
      return {
        title: typeof row.title === "string" ? row.title : "",
        url: typeof row.link === "string" ? row.link : "",
        snippet: typeof row.description === "string" ? row.description : "",
      };
    })
    .filter((source) => source.url !== "" && source.title !== "");
}

export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function researchPrompt(research: Research | null): string {
  if (!research || research.sources.length === 0) return "";

  const sources = research.sources
    .map((source, i) => `[${i + 1}] ${source.title} — ${source.url}\n${source.snippet}`)
    .join("\n\n");

  const notes = research.notes.length > 0 ? `\n\nPage extracts:\n${research.notes.join("\n\n")}` : "";

  return `\n\nResearched sources. Ground every claim, figure and date in these; if they disagree with what you assumed, follow the sources. Do not invent statistics.\n\n${sources}${notes}`;
}

export async function research(
  topic: string,
  cache?: CacheStore,
  pages = 3,
): Promise<Research | null> {
  const creds = credentials();
  if (!creds) return null;

  const key = cacheKey({ topic, kind: "research", pages });
  const cached = await cache?.get<Research>("research", key);
  if (cached) return cached;

  let sources: Source[] = [];

  try {
    const search = `https://www.google.com/search?q=${encodeURIComponent(topic)}&brd_json=1`;
    sources = parseSerp(await request(creds.key, creds.serpZone, search, "raw")).slice(0, 5);
  } catch {
    return null;
  }

  if (sources.length === 0) return null;

  const settled = await Promise.allSettled(
    sources.slice(0, pages).map(async (source) => {
      const html = await request(creds.key, creds.unlockerZone, source.url, "raw");
      return `${source.title}: ${htmlToText(html).slice(0, PAGE_BUDGET)}`;
    }),
  );

  const notes = settled
    .filter((result): result is PromiseFulfilledResult<string> => result.status === "fulfilled")
    .map((result) => result.value);

  const result: Research = { sources, notes };
  await cache?.set("research", key, result);

  return result;
}
