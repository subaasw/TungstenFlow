export type LineState = {
  text: string;
  from: number | null;
  to: number | null;
};

export function diffLines(before: string[], after: string[]): LineState[] {
  const used = new Set<number>();
  const matched = new Map<number, number>();

  before.forEach((line, i) => {
    const key = line.trim();
    if (key === "") return;
    const hit = after.findIndex((other, j) => !used.has(j) && other.trim() === key);
    if (hit >= 0) {
      used.add(hit);
      matched.set(i, hit);
    }
  });

  const states: LineState[] = [];

  before.forEach((line, i) => {
    states.push({ text: line, from: i, to: matched.get(i) ?? null });
  });

  after.forEach((line, j) => {
    if (used.has(j)) return;
    states.push({ text: line, from: null, to: j });
  });

  return states;
}

export function stepAt(steps: string[], progress: number): { index: number; local: number } {
  const transitions = Math.max(1, steps.length - 1);
  const scaled = Math.min(0.9999, Math.max(0, progress)) * transitions;
  const index = Math.floor(scaled);

  return { index, local: scaled - index };
}

export function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
