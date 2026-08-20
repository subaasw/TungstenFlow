export type Box = { x: number; y: number; width: number; height: number };

export function pointsBox(points: { x: number; y: number }[], pad = 0): Box[] {
  if (points.length === 0) return [];

  const minX = Math.min(...points.map((p) => p.x)) - pad;
  const minY = Math.min(...points.map((p) => p.y)) - pad;
  const maxX = Math.max(...points.map((p) => p.x)) + pad;
  const maxY = Math.max(...points.map((p) => p.y)) + pad;

  return [{ x: minX, y: minY, width: maxX - minX, height: maxY - minY }];
}

export function unionBox(boxes: Box[]): Box {
  if (boxes.length === 0) return { x: 0, y: 0, width: 1, height: 1 };

  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

export function fitViewBox(
  content: Box,
  frame: { width: number; height: number },
  options: { padding?: number; bottomReserve?: number; maxScale?: number } = {},
): string {
  const { padding = 90, bottomReserve = 0, maxScale = 1 } = options;

  const availableWidth = frame.width - padding * 2;
  const availableHeight = frame.height - padding * 2 - bottomReserve;

  const scale = Math.min(
    maxScale,
    availableWidth / content.width,
    availableHeight / content.height,
  );

  const viewWidth = frame.width / scale;
  const viewHeight = frame.height / scale;

  const x = content.x + content.width / 2 - viewWidth / 2;
  const y = content.y + content.height / 2 - (viewHeight - bottomReserve / scale) / 2;

  return `${x} ${y} ${viewWidth} ${viewHeight}`;
}

export function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}
