export type Rect = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

export function centreOf(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

export function trimToBoundary(rect: Rect, towards: Point, shape: string, pad = 10): Point {
  const c = centreOf(rect);
  const dx = towards.x - c.x;
  const dy = towards.y - c.y;
  if (dx === 0 && dy === 0) return c;

  const halfW = rect.width / 2 + pad;
  const halfH = rect.height / 2 + pad;

  if (shape === "ellipse") {
    const angle = Math.atan2(dy, dx);
    return { x: c.x + Math.cos(angle) * halfW, y: c.y + Math.sin(angle) * halfH };
  }

  if (shape === "diamond") {
    const t = 1 / (Math.abs(dx) / halfW + Math.abs(dy) / halfH);
    return { x: c.x + dx * t, y: c.y + dy * t };
  }

  const scale = Math.min(halfW / Math.abs(dx || 1e-6), halfH / Math.abs(dy || 1e-6));
  return { x: c.x + dx * scale, y: c.y + dy * scale };
}

function segmentHitsRect(a: Point, b: Point, rect: Rect, margin = 14): boolean {
  const left = rect.x - margin;
  const right = rect.x + rect.width + margin;
  const top = rect.y - margin;
  const bottom = rect.y + rect.height + margin;

  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (x > left && x < right && y > top && y < bottom) return true;
  }
  return false;
}

export function routeEdge(
  from: Point,
  to: Point,
  obstacles: Rect[],
  parallelIndex = 0,
): { path: string; mid: Point } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;

  const normalX = -dy / distance;
  const normalY = dx / distance;

  const blocked = obstacles.some((rect) => segmentHitsRect(from, to, rect));

  let bow = parallelIndex * 46;
  if (blocked) {
    for (const candidate of [90, -90, 150, -150, 220, -220, 300, -300]) {
      const control = {
        x: (from.x + to.x) / 2 + normalX * candidate,
        y: (from.y + to.y) / 2 + normalY * candidate,
      };
      const clear =
        !obstacles.some((rect) => segmentHitsRect(from, control, rect)) &&
        !obstacles.some((rect) => segmentHitsRect(control, to, rect));
      if (clear) {
        bow = candidate;
        break;
      }
      bow = candidate;
    }
  }

  const control = {
    x: (from.x + to.x) / 2 + normalX * bow,
    y: (from.y + to.y) / 2 + normalY * bow,
  };

  const mid = {
    x: 0.25 * from.x + 0.5 * control.x + 0.25 * to.x,
    y: 0.25 * from.y + 0.5 * control.y + 0.25 * to.y,
  };

  return {
    path: `M ${from.x} ${from.y} Q ${control.x} ${control.y} ${to.x} ${to.y}`,
    mid,
  };
}

export function parallelIndices(edges: { from: string; to: string }[]): number[] {
  const seen = new Map<string, number>();

  return edges.map((edge) => {
    const key = [edge.from, edge.to].sort().join("|");
    const count = seen.get(key) ?? 0;
    seen.set(key, count + 1);
    if (count === 0) return 0;
    return count % 2 === 1 ? Math.ceil(count / 2) : -Math.ceil(count / 2);
  });
}
