const cache = new Map<string, number>();

let ctx: CanvasRenderingContext2D | null | undefined;

function context(): CanvasRenderingContext2D | null {
  if (ctx !== undefined) return ctx;
  if (typeof document === "undefined") {
    ctx = null;
    return ctx;
  }
  ctx = document.createElement("canvas").getContext("2d");
  return ctx;
}

const FALLBACK_RATIO = 0.54;

export function textWidth(text: string, size: number, family: string): number {
  const key = `${size}|${family}|${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;

  const target = context();
  let width: number;

  if (target) {
    target.font = `${size}px ${family}`;
    width = target.measureText(text).width;
  } else {
    width = text.length * size * FALLBACK_RATIO;
  }

  cache.set(key, width);
  return width;
}

export function wrapText(
  text: string,
  size: number,
  family: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && textWidth(candidate, size, family) > maxWidth) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = candidate;
    }
  }

  if (lines.length < maxLines && current) lines.push(current);

  if (lines.length === maxLines) {
    const last = lines[maxLines - 1]!;
    const consumed = lines.join(" ").length;
    if (consumed < text.trim().length) {
      let clipped = last;
      while (clipped.length > 1 && textWidth(`${clipped}…`, size, family) > maxWidth) {
        clipped = clipped.slice(0, -1).trimEnd();
      }
      lines[maxLines - 1] = `${clipped}…`;
    }
  }

  return lines;
}

export type LabelBox = { lines: string[]; width: number; height: number; fontSize: number };

export function fitLabel(
  text: string,
  family: string,
  options: {
    maxWidth: number;
    minWidth: number;
    maxLines?: number;
    fontSize?: number;
    minFontSize?: number;
    lineHeight?: number;
  },
): LabelBox {
  const {
    maxWidth,
    minWidth,
    maxLines = 3,
    fontSize = 30,
    minFontSize = 20,
    lineHeight = 1.24,
  } = options;

  for (let size = fontSize; size >= minFontSize; size -= 2) {
    const lines = wrapText(text, size, family, maxWidth, maxLines);
    const widest = Math.max(...lines.map((line) => textWidth(line, size, family)));
    const fits = widest <= maxWidth && !lines[lines.length - 1]!.endsWith("…");

    if (fits || size === minFontSize) {
      return {
        lines,
        width: Math.max(minWidth, Math.ceil(widest)),
        height: Math.ceil(lines.length * size * lineHeight),
        fontSize: size,
      };
    }
  }

  return { lines: [text], width: minWidth, height: fontSize, fontSize };
}
