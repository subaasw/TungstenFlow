export type Rect = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };
export type Side = "top" | "bottom" | "left" | "right";
export type Route = { points: Point[]; path: string; mid: Point; end: Point; angle: number };

export const NODE_MARGIN = 18;
const STUB = 16;
const TURN_COST = 90;
const CORNER = 12;

export function centreOf(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function inflate(rect: Rect, by: number): Rect {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

function blocks(a: Point, b: Point, rect: Rect): boolean {
  const left = rect.x;
  const right = rect.x + rect.width;
  const top = rect.y;
  const bottom = rect.y + rect.height;

  if (a.y === b.y) {
    if (a.y <= top || a.y >= bottom) return false;
    return Math.max(a.x, b.x) > left && Math.min(a.x, b.x) < right;
  }

  if (a.x <= left || a.x >= right) return false;
  return Math.max(a.y, b.y) > top && Math.min(a.y, b.y) < bottom;
}

function sideFor(from: Rect, to: Rect): Side {
  const a = centreOf(from);
  const b = centreOf(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const clearsVertically =
    to.y > from.y + from.height || to.y + to.height < from.y;

  if (Math.abs(dy) >= Math.abs(dx) || clearsVertically) return dy >= 0 ? "bottom" : "top";
  return dx >= 0 ? "right" : "left";
}

function opposite(side: Side): Side {
  if (side === "top") return "bottom";
  if (side === "bottom") return "top";
  if (side === "left") return "right";
  return "left";
}

function portOn(rect: Rect, side: Side, offset: number, out: number): Point {
  const c = centreOf(rect);
  const spanX = Math.max(0, rect.width / 2 - CORNER * 2);
  const spanY = Math.max(0, rect.height / 2 - CORNER * 2);
  const shift = (o: number, span: number) => Math.max(-span, Math.min(span, o));

  if (side === "top") return { x: c.x + shift(offset, spanX), y: rect.y - out };
  if (side === "bottom") return { x: c.x + shift(offset, spanX), y: rect.y + rect.height + out };
  if (side === "left") return { x: rect.x - out, y: c.y + shift(offset, spanY) };
  return { x: rect.x + rect.width + out, y: c.y + shift(offset, spanY) };
}

const LANE_STEP = 16;
const LANES = 5;

function axisLines(rects: Rect[], extra: number[], pick: "x" | "y", lane = 0): number[] {
  const values = new Set<number>(extra);

  const out = NODE_MARGIN + STUB + (lane % LANES) * LANE_STEP;

  for (const rect of rects) {
    const lo = pick === "x" ? rect.x : rect.y;
    const size = pick === "x" ? rect.width : rect.height;
    values.add(lo - out);
    values.add(lo + size + out);
    values.add(lo + size / 2);
  }

  const sorted = [...values].sort((a, b) => a - b);
  const shift = (lane % LANES) * LANE_STEP - ((LANES - 1) / 2) * LANE_STEP;

  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    if (b - a > NODE_MARGIN * 4) gaps.push((a + b) / 2 + shift);
  }

  return [...new Set([...sorted, ...gaps])].sort((a, b) => a - b);
}

const CONGESTION = 70;

function laneKey(a: Point, b: Point): string {
  return a.y === b.y ? `h:${a.y}` : `v:${a.x}`;
}

function search(
  start: Point,
  goal: Point,
  xs: number[],
  ys: number[],
  walls: Rect[],
  used: Map<string, number>,
): Point[] | null {
  const xi = xs.indexOf(start.x);
  const yi = ys.indexOf(start.y);
  const gx = xs.indexOf(goal.x);
  const gy = ys.indexOf(goal.y);
  if (xi < 0 || yi < 0 || gx < 0 || gy < 0) return null;

  const key = (x: number, y: number, d: number) => (y * xs.length + x) * 3 + d;
  const seen = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const open: { x: number; y: number; d: number; g: number; f: number }[] = [];

  const h = (x: number, y: number) => Math.abs(xs[x]! - goal.x) + Math.abs(ys[y]! - goal.y);
  open.push({ x: xi, y: yi, d: 0, g: 0, f: h(xi, yi) });
  seen.set(key(xi, yi, 0), 0);

  while (open.length > 0) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i]!.f < open[best]!.f) best = i;
    const current = open.splice(best, 1)[0]!;

    if (current.x === gx && current.y === gy) {
      const points: Point[] = [];
      let node = key(current.x, current.y, current.d);
      let cx = current.x;
      let cy = current.y;
      while (true) {
        points.unshift({ x: xs[cx]!, y: ys[cy]! });
        const prev = cameFrom.get(node);
        if (prev === undefined) break;
        node = prev;
        const cell = Math.floor(prev / 3);
        cx = cell % xs.length;
        cy = Math.floor(cell / xs.length);
      }
      return points;
    }

    const moves = [
      { dx: 1, dy: 0, d: 1 },
      { dx: -1, dy: 0, d: 1 },
      { dx: 0, dy: 1, d: 2 },
      { dx: 0, dy: -1, d: 2 },
    ];

    for (const move of moves) {
      const nx = current.x + move.dx;
      const ny = current.y + move.dy;
      if (nx < 0 || ny < 0 || nx >= xs.length || ny >= ys.length) continue;

      const a = { x: xs[current.x]!, y: ys[current.y]! };
      const b = { x: xs[nx]!, y: ys[ny]! };
      if (walls.some((rect) => blocks(a, b, rect))) continue;

      const step = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      const turn = current.d !== 0 && current.d !== move.d ? TURN_COST : 0;
      const busy = (used.get(laneKey(a, b)) ?? 0) * CONGESTION;
      const g = current.g + step + turn + busy;
      const id = key(nx, ny, move.d);
      if ((seen.get(id) ?? Infinity) <= g) continue;

      seen.set(id, g);
      cameFrom.set(id, key(current.x, current.y, current.d));
      open.push({ x: nx, y: ny, d: move.d, g, f: g + h(nx, ny) });
    }
  }

  return null;
}

function simplify(points: Point[]): Point[] {
  const out: Point[] = [];

  for (const point of points) {
    const n = out.length;
    if (n >= 2) {
      const a = out[n - 2]!;
      const b = out[n - 1]!;
      const collinear =
        (a.x === b.x && b.x === point.x) || (a.y === b.y && b.y === point.y);
      if (collinear) {
        out[n - 1] = point;
        continue;
      }
    }
    if (n >= 1 && out[n - 1]!.x === point.x && out[n - 1]!.y === point.y) continue;
    out.push(point);
  }

  return out;
}

export function roundedPath(points: Point[], radius = CORNER): string {
  if (points.length < 2) return "";
  if (points.length === 2) {
    return `M ${points[0]!.x} ${points[0]!.y} L ${points[1]!.x} ${points[1]!.y}`;
  }

  let d = `M ${points[0]!.x} ${points[0]!.y}`;

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const next = points[i + 1]!;

    const inLen = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const outLen = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(radius, inLen / 2, outLen / 2);

    const t1 = { x: curr.x - ((curr.x - prev.x) / (inLen || 1)) * r, y: curr.y - ((curr.y - prev.y) / (inLen || 1)) * r };
    const t2 = { x: curr.x + ((next.x - curr.x) / (outLen || 1)) * r, y: curr.y + ((next.y - curr.y) / (outLen || 1)) * r };

    d += ` L ${t1.x} ${t1.y} Q ${curr.x} ${curr.y} ${t2.x} ${t2.y}`;
  }

  const last = points[points.length - 1]!;
  return `${d} L ${last.x} ${last.y}`;
}

function midpointOf(points: Point[]): Point {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  }

  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + len >= total / 2) {
      const t = len === 0 ? 0 : (total / 2 - walked) / len;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    walked += len;
  }

  return points[0] ?? { x: 0, y: 0 };
}

export function routeGraph(
  rects: Record<string, Rect>,
  edges: { from: string; to: string }[],
  headroom = 0,
): Route[] {
  const all = Object.values(rects);
  const walls = all.map((rect) => inflate(rect, NODE_MARGIN));
  const used = new Map<string, number>();

  const fanout = new Map<string, number>();
  const fanin = new Map<string, number>();

  const slot = edges.map((edge) => {
    const from = rects[edge.from];
    const to = rects[edge.to];
    if (!from || !to || edge.from === edge.to) return null;

    const side = sideFor(from, to);
    const enterSide = opposite(side);
    const outKey = `${edge.from}|${side}`;
    const inKey = `${edge.to}|${enterSide}`;
    const outIndex = fanout.get(outKey) ?? 0;
    const inIndex = fanin.get(inKey) ?? 0;
    fanout.set(outKey, outIndex + 1);
    fanin.set(inKey, inIndex + 1);

    return { side, enterSide, outIndex, inIndex, outKey, inKey };
  });

  return edges.map((edge, i) => {
    const from = rects[edge.from];
    const to = rects[edge.to];
    const entry = slot[i]!;

    if (!from || !to || !entry) {
      const c = from ? centreOf(from) : { x: 0, y: 0 };
      return { points: [c, c], path: "", mid: c, end: c, angle: 0 };
    }

    const spread = 40;
    const outTotal = fanout.get(entry.outKey) ?? 1;
    const inTotal = fanin.get(entry.inKey) ?? 1;
    const outOffset = (entry.outIndex - (outTotal - 1) / 2) * spread;
    const inOffset = (entry.inIndex - (inTotal - 1) / 2) * spread;

    const start = portOn(from, entry.side, outOffset, NODE_MARGIN + STUB);
    const goal = portOn(to, entry.enterSide, inOffset, NODE_MARGIN + STUB + headroom);

    const xs = axisLines(all, [start.x, goal.x], "x", i);
    const ys = axisLines(all, [start.y, goal.y], "y", i);

    const found = search(start, goal, xs, ys, walls, used);

    const launch = portOn(from, entry.side, outOffset, 2);
    const touchdown = portOn(to, entry.enterSide, inOffset, 6);
    const points = simplify([launch, ...(found ?? [start, goal]), touchdown]);

    for (let p = 1; p < points.length; p++) {
      const key = laneKey(points[p - 1]!, points[p]!);
      used.set(key, (used.get(key) ?? 0) + 1);
    }

    const tail = points[points.length - 1]!;
    const before = points[points.length - 2] ?? points[0]!;

    return {
      points,
      path: roundedPath(points),
      mid: midpointOf(points),
      end: tail,
      angle: Math.atan2(tail.y - before.y, tail.x - before.x),
    };
  });
}
