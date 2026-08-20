import type { Rect } from "./route";

export type LayoutKind = "flow" | "row" | "column" | "radial" | "hierarchy";

const NODE_W = 290;
const NODE_H = 150;
const GAP_X = 170;
const GAP_Y = 200;

export function arrange(
  kind: LayoutKind,
  count: number,
  edges: { from: string; to: string }[],
  ids: string[],
): Rect[] {
  const box = (x: number, y: number): Rect => ({
    x: x - NODE_W / 2,
    y: y - NODE_H / 2,
    width: NODE_W,
    height: NODE_H,
  });

  if (kind === "radial" && count > 1) {
    const radius = Math.max(300, (count - 1) * 90);
    return Array.from({ length: count }, (_, i) => {
      if (i === 0) return box(0, 0);
      const angle = ((i - 1) / (count - 1)) * Math.PI * 2 - Math.PI / 2;
      return box(Math.cos(angle) * radius, Math.sin(angle) * radius);
    });
  }

  if (kind === "column") {
    return Array.from({ length: count }, (_, i) =>
      box(0, i * (NODE_H + GAP_Y * 0.55) - ((count - 1) * (NODE_H + GAP_Y * 0.55)) / 2),
    );
  }

  if (kind === "hierarchy") {
    const depth = depths(ids, edges);
    const byLevel = new Map<number, string[]>();
    ids.forEach((id) => {
      const level = depth.get(id) ?? 0;
      byLevel.set(level, [...(byLevel.get(level) ?? []), id]);
    });

    return ids.map((id) => {
      const level = depth.get(id) ?? 0;
      const siblings = byLevel.get(level) ?? [];
      const index = siblings.indexOf(id);
      const rowWidth = siblings.length * NODE_W + (siblings.length - 1) * GAP_X;
      return box(
        -rowWidth / 2 + index * (NODE_W + GAP_X) + NODE_W / 2,
        level * (NODE_H + GAP_Y),
      );
    });
  }

  const perRow = kind === "row" ? count : Math.min(count, 4);
  const rows = Math.ceil(count / perRow);

  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const inRow = Math.min(perRow, count - row * perRow);
    const rowWidth = inRow * NODE_W + (inRow - 1) * GAP_X;
    return box(
      -rowWidth / 2 + col * (NODE_W + GAP_X) + NODE_W / 2,
      row * (NODE_H + GAP_Y) - ((rows - 1) * (NODE_H + GAP_Y)) / 2,
    );
  });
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

  for (const id of ids) if (!depth.has(id)) depth.set(id, 0);
  return depth;
}
