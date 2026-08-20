import type { WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate } from "remotion";
import { fitViewBox, truncate, unionBox } from "./fit";
import { Icon, hasIcon } from "./Icon";
import { Illustration } from "./Illustration";
import { hasIllustration } from "./illustrations";
import { centreOf, parallelIndices, routeEdge, trimToBoundary, type Rect } from "./route";
import { useTheme } from "./theme";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useReveal } from "./useReveal";

export type GraphNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape?: "rect" | "diamond" | "ellipse" | "hexagon";
  icon?: string;
  accent?: boolean;
};

export type GraphEdge = {
  from: string;
  to: string;
  label?: string;
  style?: "solid" | "dashed" | "thick";
  path?: string;
};

type Props = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  captions: WordTiming[];
  frame: { width: number; height: number };
};

export const SketchGraph: React.FC<Props> = ({ nodes, edges, captions, frame }) => {
  const theme = useTheme();
  const generator = useRoughGenerator();
  const order = drawOrder(nodes, edges);
  const reveal = useReveal(captions, order.length);
  const indexOf = new Map(order.map((step, index) => [stepKey(step), index]));

  const rects = new Map<string, Rect>(
    nodes.map((n) => [n.id, { x: n.x, y: n.y, width: n.width, height: n.height }]),
  );
  const shapeOf = new Map(nodes.map((n) => [n.id, n.shape ?? "rect"]));
  const offsets = parallelIndices(edges);

  const routed = edges.map((edge, i) => {
    const fromRect = rects.get(edge.from);
    const toRect = rects.get(edge.to);
    if (!fromRect || !toRect) return null;

    const start = trimToBoundary(
      fromRect,
      centreOf(toRect),
      shapeOf.get(edge.from) ?? "rect",
    );
    const end = trimToBoundary(toRect, centreOf(fromRect), shapeOf.get(edge.to) ?? "rect");

    const obstacles = nodes
      .filter((n) => n.id !== edge.from && n.id !== edge.to)
      .map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));

    const { path, mid } = routeEdge(start, end, obstacles, offsets[i] ?? 0);
    return { path, mid, end, start };
  });

  const contentBoxes = nodes.map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));
  const viewBox = fitViewBox(unionBox(contentBoxes), frame, {
    padding: 110,
    maxScale: 1.55,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.fontFamily }}>
      <svg width={frame.width} height={frame.height} viewBox={viewBox}>
        {edges.map((edge, i) => {
          const geometry = routed[i];
          const step = indexOf.get(`e:${edge.from}->${edge.to}:${i}`);
          if (!geometry || step === undefined) return null;

          const progress = reveal.progress(step);
          if (progress <= 0) return null;

          const width = edge.style === "thick" ? 5 : 2.8;
          const drawn = generator.path(geometry.path, {
            ...HAND_DRAWN,
            roughness: theme.roughness,
            bowing: theme.bowing,
            seed: seedFor(`${edge.from}${edge.to}${i}`),
            stroke: theme.muted,
            strokeWidth: width,
            strokeLineDash: edge.style === "dashed" ? [14, 12] : undefined,
          });

          const tail = tangentAt(geometry.path, geometry.end);

          return (
            <g key={`${edge.from}-${edge.to}-${i}`}>
              <g style={{ clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)` }}>
                {drawn.sets.map((set, j) => (
                  <path
                    key={j}
                    d={generator.opsToPath(set)}
                    stroke={theme.muted}
                    strokeWidth={width}
                    fill="none"
                  />
                ))}
              </g>

              {progress > 0.82 ? (
                <polygon
                  points={arrowPoints(geometry.end, tail)}
                  fill={theme.muted}
                  opacity={(progress - 0.82) / 0.18}
                />
              ) : null}

              {edge.label ? (
                <g opacity={progress}>
                  <rect
                    x={geometry.mid.x - edge.label.length * 6.2 - 8}
                    y={geometry.mid.y - 18}
                    width={edge.label.length * 12.4 + 16}
                    height={30}
                    rx={6}
                    fill={theme.background}
                    opacity={0.92}
                  />
                  <text
                    x={geometry.mid.x}
                    y={geometry.mid.y + 4}
                    fill={theme.muted}
                    fontSize={22}
                    textAnchor="middle"
                    fontFamily={theme.fontFamily}
                  >
                    {truncate(edge.label, 20)}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}

        {nodes.map((node) => {
          const step = indexOf.get(`n:${node.id}`);
          if (step === undefined) return null;

          const progress = reveal.progress(step);
          if (progress <= 0) return null;

          const stroke = node.accent ? theme.accent : theme.ink;
          const filled = node.accent || seedFor(node.id) % 3 === 0;
          const fillColor = node.accent ? theme.accentSoft : theme.paper;
          const options = {
            ...HAND_DRAWN,
            roughness: theme.roughness,
            bowing: theme.bowing,
            fillWeight: theme.fillWeight,
            hachureAngle: theme.hachureAngle,
            seed: seedFor(node.id + node.label),
            stroke,
            fill: filled ? fillColor : undefined,
            fillStyle: node.accent ? theme.fillStyle : "solid",
          };

          const shape = buildShape(generator, node, options);
          const cx = node.x + node.width / 2;
          const cy = node.y + node.height / 2;
          const scale = interpolate(progress, [0, 1], [0.9, 1]);
          const showIcon = hasIcon(node.icon) || hasIllustration(node.icon);
          const labelY = showIcon ? cy + 34 : cy + 9;

          return (
            <g
              key={node.id}
              opacity={progress}
              transform={`translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`}
            >
              {shape.sets.map((set, j) => {
                const hatch = set.type === "fillSketch";
                return (
                  <path
                    key={j}
                    d={generator.opsToPath(set)}
                    stroke={set.type === "fillPath" ? "none" : hatch ? fillColor : stroke}
                    fill={set.type === "fillPath" ? fillColor : "none"}
                    strokeWidth={hatch ? 1.6 : node.accent ? 3.4 : 2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}

              {node.icon && hasIllustration(node.icon) ? (
                <Illustration name={node.icon} x={cx} y={cy - 24} size={52} color={stroke} />
              ) : showIcon && node.icon ? (
                <Icon name={node.icon} x={cx} y={cy - 26} color={stroke} size={38} />
              ) : null}

              <text
                x={cx}
                y={labelY}
                fill={theme.ink}
                fontSize={labelFontSize(node.label, node.width)}
                textAnchor="middle"
                fontFamily={theme.fontFamily}
              >
                {truncate(node.label, 26)}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

function labelFontSize(label: string, width: number): number {
  return Math.max(16, Math.min(28, (width - 40) / (label.length * 0.55)));
}

function buildShape(
  generator: ReturnType<typeof useRoughGenerator>,
  node: GraphNode,
  options: Parameters<ReturnType<typeof useRoughGenerator>["rectangle"]>[4],
) {
  const { x, y, width, height, shape = "rect" } = node;

  if (shape === "diamond") {
    return generator.polygon(
      [
        [x + width / 2, y],
        [x + width, y + height / 2],
        [x + width / 2, y + height],
        [x, y + height / 2],
      ],
      options,
    );
  }

  if (shape === "ellipse") {
    return generator.ellipse(x + width / 2, y + height / 2, width, height, options);
  }

  if (shape === "hexagon") {
    const inset = width * 0.18;
    return generator.polygon(
      [
        [x + inset, y],
        [x + width - inset, y],
        [x + width, y + height / 2],
        [x + width - inset, y + height],
        [x + inset, y + height],
        [x, y + height / 2],
      ],
      options,
    );
  }

  return generator.rectangle(x, y, width, height, options);
}

function tangentAt(path: string, end: { x: number; y: number }): number {
  const match = /Q\s*([-\d.]+)\s+([-\d.]+)/.exec(path);
  if (!match) return 0;
  const cx = Number(match[1]);
  const cy = Number(match[2]);
  return Math.atan2(end.y - cy, end.x - cx);
}

function arrowPoints(tip: { x: number; y: number }, angle: number): string {
  const size = 21;
  const left = {
    x: tip.x - Math.cos(angle - 0.42) * size,
    y: tip.y - Math.sin(angle - 0.42) * size,
  };
  const right = {
    x: tip.x - Math.cos(angle + 0.42) * size,
    y: tip.y - Math.sin(angle + 0.42) * size,
  };
  return `${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`;
}

type Step = { kind: "node"; id: string } | { kind: "edge"; from: string; to: string; at: number };

function stepKey(step: Step): string {
  return step.kind === "node" ? `n:${step.id}` : `e:${step.from}->${step.to}:${step.at}`;
}

function drawOrder(nodes: GraphNode[], edges: GraphEdge[]): Step[] {
  const steps: Step[] = [];
  const drawn = new Set<string>();

  const drawNode = (id: string) => {
    if (drawn.has(id) || !nodes.some((n) => n.id === id)) return;
    drawn.add(id);
    steps.push({ kind: "node", id });
  };

  const first = nodes[0];
  if (first) drawNode(first.id);

  let remaining = edges.map((edge, at) => ({ ...edge, at }));
  let guard = remaining.length + nodes.length + 1;

  while (remaining.length > 0 && guard-- > 0) {
    const next =
      remaining.find((edge) => drawn.has(edge.from)) ??
      remaining.find((edge) => drawn.has(edge.to)) ??
      remaining[0];
    if (!next) break;

    drawNode(next.from);
    steps.push({ kind: "edge", from: next.from, to: next.to, at: next.at });
    drawNode(next.to);

    remaining = remaining.filter((edge) => edge.at !== next.at);
  }

  for (const node of nodes) drawNode(node.id);

  return steps;
}
