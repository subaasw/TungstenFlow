import type { Rect } from "./route";

export type LayoutKind = "flow" | "row" | "column" | "radial" | "hierarchy";
export type Size = { width: number; height: number };

const GAP_X = 120;
const GAP_Y = 170;

function rowRects(sizes: Size[], indices: number[], y: number, gap: number): Rect[] {
  const width = Math.max(...indices.map((i) => sizes[i]!.width));
  const height = Math.max(...indices.map((i) => sizes[i]!.height));
  const total = indices.length * width + (indices.length - 1) * gap;

  return indices.map((_, slot) => ({
    x: -total / 2 + slot * (width + gap),
    y: y - height / 2,
    width,
    height,
  }));
}

export function arrange(
  kind: LayoutKind,
  sizes: Size[],
  edges: { from: string; to: string }[],
  ids: string[],
): Rect[] {
  const count = sizes.length;
  if (count === 0) return [];

  const out: Rect[] = new Array(count);

  if (kind === "radial" && count > 1) {
    const widest = Math.max(...sizes.map((s) => s.width));
    const tallest = Math.max(...sizes.map((s) => s.height));
    const radius = Math.max(widest + tallest, ((count - 1) * (widest + GAP_X)) / (Math.PI * 1.1));

    return sizes.map((size, i) => {
      if (i === 0) return { x: -size.width / 2, y: -size.height / 2, ...size };
      const angle = ((i - 1) / (count - 1)) * Math.PI * 2 - Math.PI / 2;
      return {
        x: Math.cos(angle) * radius - size.width / 2,
        y: Math.sin(angle) * radius - size.height / 2,
        ...size,
      };
    });
  }

  if (kind === "column") {
    const width = Math.max(...sizes.map((s) => s.width));
    let y = 0;
    const rects = sizes.map((size) => {
      const rect = { x: -width / 2, y, width, height: size.height };
      y += size.height + GAP_Y * 0.55;
      return rect;
    });
    const shift = (y - GAP_Y * 0.55) / 2;
    return rects.map((rect) => ({ ...rect, y: rect.y - shift }));
  }

  const levels: number[][] = [];

  if (kind === "hierarchy") {
    const depth = depths(ids, edges);
    const byLevel = new Map<number, number[]>();
    ids.forEach((id, i) => {
      const level = depth.get(id) ?? 0;
      byLevel.set(level, [...(byLevel.get(level) ?? []), i]);
    });
    [...byLevel.keys()].sort((a, b) => a - b).forEach((key) => levels.push(byLevel.get(key)!));
  } else {
    const perRow = kind === "row" ? count : Math.min(count, 4);
    for (let i = 0; i < count; i += perRow) {
      levels.push(Array.from({ length: Math.min(perRow, count - i) }, (_, k) => i + k));
    }
  }

  const heights = levels.map((indices) => Math.max(...indices.map((i) => sizes[i]!.height)));
  const totalHeight =
    heights.reduce((sum, h) => sum + h, 0) + (levels.length - 1) * GAP_Y;

  let y = -totalHeight / 2;
  levels.forEach((indices, level) => {
    const height = heights[level]!;
    const rects = rowRects(sizes, indices, y + height / 2, GAP_X);
    indices.forEach((nodeIndex, slot) => {
      out[nodeIndex] = rects[slot]!;
    });
    y += height + GAP_Y;
  });

  return out;
}

function depths(ids: string[], edges: { from: string; to: string }[]): Map<string, number> {
  const depth = new Map<string, number>();
  const targets = new Set(edges.map((e) => e.to));
  const roots = ids.filter((id) => !targets.has(id));

  const queue = (roots.length > 0 ? roots : ids.slice(0, 1)).map((id) => ({ id, level: 0 }));
  for (const start of queue) depth.set(start.id, 0);

  let guard = ids.length * edges.length + ids.length + 1;
  while (queue.length > 0 && guard-- > 0) {
    const current = queue.shift();
    if (!current) break;

    for (const edge of edges) {
      if (edge.from !== current.id) continue;
      const next = current.level + 1;
      if ((depth.get(edge.to) ?? -1) >= next) continue;
      depth.set(edge.to, next);
      queue.push({ id: edge.to, level: next });
    }
  }

  return depth;
}
