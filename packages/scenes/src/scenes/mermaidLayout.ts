export type MermaidNode = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  shape: "rect" | "diamond" | "ellipse";
};

export type MermaidEdge = {
  d: string;
  label?: string;
  fromIndex: number;
  toIndex: number;
};

export type MermaidLayout = {
  nodes: MermaidNode[];
  edges: MermaidEdge[];
};

const cache = new Map<string, Promise<MermaidLayout>>();

export function getMermaidLayout(diagram: string): Promise<MermaidLayout> {
  const existing = cache.get(diagram);
  if (existing) return existing;

  const pending = computeLayout(diagram);
  cache.set(diagram, pending);
  return pending;
}

function stableId(diagram: string): string {
  let hash = 0;
  for (let i = 0; i < diagram.length; i++) {
    hash = (hash * 31 + diagram.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

async function computeLayout(diagram: string): Promise<MermaidLayout> {
  const { default: mermaid } = await import("mermaid");

  mermaid.initialize({ startOnLoad: false, theme: "base", flowchart: { padding: 18 } });

  const { svg } = await mermaid.render(`tf-${stableId(diagram)}`, diagram);

  const host = document.createElement("div");
  host.style.position = "absolute";
  host.style.left = "-99999px";
  host.style.top = "0";
  host.innerHTML = svg;
  document.body.appendChild(host);

  try {
    return extract(host);
  } finally {
    host.remove();
  }
}

function extract(host: HTMLElement): MermaidLayout {
  const root = host.querySelector("svg");
  if (!root) return { nodes: [], edges: [] };

  const nodes: MermaidNode[] = [];
  const centres: { x: number; y: number }[] = [];

  for (const element of Array.from(root.querySelectorAll("g.node"))) {
    const shapeEl = element.querySelector("rect, polygon, circle, ellipse, path");
    if (!shapeEl) continue;

    const box = (shapeEl as SVGGraphicsElement).getBBox();
    const matrix = (shapeEl as SVGGraphicsElement).getCTM();
    const rootMatrix = (root as SVGGraphicsElement).getCTM();

    let offsetX = 0;
    let offsetY = 0;
    if (matrix && rootMatrix) {
      const relative = rootMatrix.inverse().multiply(matrix);
      offsetX = relative.e;
      offsetY = relative.f;
    }

    const tag = shapeEl.tagName.toLowerCase();
    nodes.push({
      x: offsetX + box.x,
      y: offsetY + box.y,
      width: box.width,
      height: box.height,
      label: (element.textContent ?? "").trim(),
      shape: tag === "polygon" ? "diamond" : tag === "circle" || tag === "ellipse" ? "ellipse" : "rect",
    });
    centres.push({ x: offsetX + box.x + box.width / 2, y: offsetY + box.y + box.height / 2 });
  }

  const labels = Array.from(root.querySelectorAll("g.edgeLabel, .edgeLabel"))
    .map((el) => {
      const text = (el.textContent ?? "").trim();
      if (!text) return null;

      const box = (el as SVGGraphicsElement).getBBox?.();
      const matrix = (el as SVGGraphicsElement).getCTM?.();
      const rootMatrix = (root as SVGGraphicsElement).getCTM();
      if (!box || !matrix || !rootMatrix) return null;

      const relative = rootMatrix.inverse().multiply(matrix);
      return {
        text,
        x: relative.e + box.x + box.width / 2,
        y: relative.f + box.y + box.height / 2,
      };
    })
    .filter((label): label is { text: string; x: number; y: number } => label !== null);

  const used = new Set<number>();
  const edges: MermaidEdge[] = [];
  const paths = Array.from(
    root.querySelectorAll("path.flowchart-link, .edgePath path, g.edgePaths path"),
  );

  for (const path of paths) {
    const d = path.getAttribute("d");
    if (!d) continue;

    const ends = endpointsOf(path as SVGPathElement);
    const midpoint = midpointOf(path as SVGPathElement);

    let labelIndex = -1;
    let bestDistance = Infinity;
    labels.forEach((label, index) => {
      if (used.has(index)) return;
      const distance = (label.x - midpoint.x) ** 2 + (label.y - midpoint.y) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        labelIndex = index;
      }
    });

    let label: string | undefined;
    if (labelIndex >= 0 && bestDistance < 140 ** 2) {
      used.add(labelIndex);
      label = labels[labelIndex]?.text;
    }

    edges.push({
      d,
      label,
      fromIndex: nearest(centres, ends.start),
      toIndex: nearest(centres, ends.end),
    });
  }

  return { nodes, edges };
}

function midpointOf(path: SVGPathElement) {
  const point = path.getPointAtLength(path.getTotalLength() / 2);
  return { x: point.x, y: point.y };
}

function endpointsOf(path: SVGPathElement) {
  const length = path.getTotalLength();
  const start = path.getPointAtLength(0);
  const end = path.getPointAtLength(length);
  return { start: { x: start.x, y: start.y }, end: { x: end.x, y: end.y } };
}

function nearest(centres: { x: number; y: number }[], point: { x: number; y: number }): number {
  let best = -1;
  let bestDistance = Infinity;

  centres.forEach((centre, index) => {
    const distance = (centre.x - point.x) ** 2 + (centre.y - point.y) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });

  return best;
}
