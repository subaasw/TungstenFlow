import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

export type CacheStore = {
  get<T>(namespace: string, key: string): Promise<T | undefined>;
  set<T>(namespace: string, key: string, value: T): Promise<void>;
};

export function cacheKey(parts: Record<string, unknown>): string {
  const canonical = JSON.stringify(parts, Object.keys(parts).sort());
  return createHash("sha256").update(canonical).digest("hex").slice(0, 32);
}

export function fileCache(root: string): CacheStore {
  return {
    async get<T>(namespace: string, key: string): Promise<T | undefined> {
      try {
        const raw = await readFile(join(root, namespace, `${key}.json`), "utf8");
        return JSON.parse(raw) as T;
      } catch {
        return undefined;
      }
    },

    async set<T>(namespace: string, key: string, value: T): Promise<void> {
      const dir = join(root, namespace);
      await mkdir(dir, { recursive: true });
      const path = join(dir, `${key}.json`);
      const temp = `${path}.${process.pid}.tmp`;
      await writeFile(temp, JSON.stringify(value, null, 2), "utf8");
      const { rename } = await import("node:fs/promises");
      await rename(temp, path);
    },
  };
}

export const memoryCache = (): CacheStore => {
  const store = new Map<string, unknown>();
  return {
    async get<T>(namespace: string, key: string) {
      return store.get(`${namespace}/${key}`) as T | undefined;
    },
    async set<T>(namespace: string, key: string, value: T) {
      store.set(`${namespace}/${key}`, value);
    },
  };
};

export type CacheEntrySummary = {
  namespace: string;
  key: string;
  bytes: number;
  modified: string;
};

export async function summarizeCache(root: string): Promise<CacheEntrySummary[]> {
  const summaries: CacheEntrySummary[] = [];

  let namespaces: string[];
  try {
    namespaces = await readdir(root);
  } catch {
    return summaries;
  }

  for (const namespace of namespaces) {
    let files: string[];
    try {
      files = await readdir(join(root, namespace));
    } catch {
      continue;
    }

    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const info = await stat(join(root, namespace, file));
      summaries.push({
        namespace,
        key: file.replace(/\.json$/, ""),
        bytes: info.size,
        modified: info.mtime.toISOString(),
      });
    }
  }

  return summaries;
}
