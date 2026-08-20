import { type WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fitViewBox, pointsBox, unionBox } from "./fit";
import { Icon, hasIcon } from "./Icon";
import { Illustration } from "./Illustration";
import { hasIllustration } from "./illustrations";
import { fitLabel } from "./measure";
import { NODE_MARGIN, routeGraph, type Rect, type Route } from "./route";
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

const LABEL_PAD_X = 26;
const EDGE_LABEL_SIZE = 22;

export const SketchGraph: React.FC<Props> = ({ nodes, edges, captions, frame }) => {
  const theme = useTheme();
  const generator = useRoughGenerator();
  const currentFrame = useCurrentFrame();
  const order = drawOrder(nodes, edges);
  const reveal = useReveal(captions, order.length);
  const indexOf = new Map(order.map((step, index) => [stepKey(step), index]));

  const rects: Record<string, Rect> = Object.fromEntries(
    nodes.map((n) => [n.id, { x: n.x, y: n.y, width: n.width, height: n.height }]),
  );

  const routed = routeGraph(rects, edges);

  const labels = new Map(
    nodes.map((node) => {
      const showIcon = hasIcon(node.icon) || hasIllustration(node.icon);
      return [
        node.id,
        fitLabel(node.label, theme.fontFamily, {
          maxWidth: node.width - LABEL_PAD_X * 2,
          minWidth: 40,
          maxLines: showIcon ? 2 : 3,
          fontSize: 30,
          minFontSize: 18,
        }),
      ];
    }),
  );

  const edgeLabelBoxes = edges.flatMap((edge, i) => {
    const geometry = routed[i];
    if (!edge.label || !geometry) return [];
    const width = edge.label.length * EDGE_LABEL_SIZE * 0.54 + 20;
    return [
      {
        x: geometry.mid.x - width / 2,
        y: geometry.mid.y - 20,
        width,
        height: 36,
      },
    ];
  });

  const nodeBoxes = nodes.map((n) => ({ x: n.x, y: n.y, width: n.width, height: n.height }));
  const routePoints = routed.flatMap((route) => route.points);

  const viewBox = fitViewBox(
    unionBox([...nodeBoxes, ...pointsBox(routePoints, 8), ...edgeLabelBoxes]),
    frame,
    { padding: 64, maxScale: 1 },
  );

  const scale = frame.width / Number(viewBox.split(" ")[2] ?? frame.width);
  const headLen = Math.max(14, 20 / Math.max(scale, 0.2));

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.fontFamily }}>
      <svg width={frame.width} height={frame.height} viewBox={viewBox}>
        {edges.map((edge, i) => {
          const geometry = routed[i];
          const step = indexOf.get(`e:${edge.from}->${edge.to}:${i}`);
          if (!geometry || step === undefined || !geometry.path) return null;

          const progress = reveal.progress(step);
          if (progress <= 0) return null;

          const width = edge.style === "thick" ? 5 : 2.8;
          const stroke = edge.style === "thick" ? theme.accent : theme.muted;
          const revealing = progress < 1;

          const drawn = generator.path(geometry.path, {
            ...HAND_DRAWN,
            roughness: theme.roughness * 0.55,
            bowing: theme.bowing * 0.4,
            preserveVertices: true,
            seed: seedFor(`${edge.from}${edge.to}${i}`),
            stroke,
            strokeWidth: width,
          });

          return (
            <g key={`${edge.from}-${edge.to}-${i}`}>
              {drawn.sets.map((set, j) => (
                <path
                  key={j}
                  d={generator.opsToPath(set)}
                  stroke={stroke}
                  strokeWidth={width}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={revealing ? 1 : undefined}
                  strokeDasharray={
                    revealing ? 1 : edge.style === "dashed" ? "14 12" : undefined
                  }
                  strokeDashoffset={revealing ? 1 - progress : undefined}
                />
              ))}

              {progress >= 1 ? (
                <path
                  d={geometry.path}
                  stroke={theme.accent}
                  strokeWidth={width * 0.9}
                  fill="none"
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray="0.05 0.17"
                  strokeDashoffset={-((currentFrame * 0.0055) % 0.22)}
                  opacity={0.5}
                />
              ) : null}

              {progress > 0.82 ? (
                <ArrowHead
                  generator={generator}
                  route={geometry}
                  size={headLen}
                  colour={stroke}
                  width={width}
                  seed={seedFor(`head${edge.from}${edge.to}${i}`)}
                  opacity={(progress - 0.82) / 0.18}
                />
              ) : null}

              {edge.label ? (
                <g opacity={progress}>
                  <rect
                    x={geometry.mid.x - (edge.label.length * EDGE_LABEL_SIZE * 0.54 + 20) / 2}
                    y={geometry.mid.y - 20}
                    width={edge.label.length * EDGE_LABEL_SIZE * 0.54 + 20}
                    height={36}
                    rx={8}
                    fill={theme.background}
                    opacity={0.94}
                  />
                  <text
                    x={geometry.mid.x}
                    y={geometry.mid.y + 5}
                    fill={theme.muted}
                    fontSize={EDGE_LABEL_SIZE}
                    textAnchor="middle"
                    fontFamily={theme.fontFamily}
                  >
                    {edge.label}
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
          const fillColor = node.accent ? theme.accentSoft : theme.paper;
          const fillStyle = node.accent ? theme.fillStyle : "solid";
          const hatchStroke = node.accent ? theme.accent : theme.ink;

          const options = {
            ...HAND_DRAWN,
            roughness: theme.roughness,
            bowing: theme.bowing,
            fillWeight: theme.fillWeight,
            hachureAngle: theme.hachureAngle,
            seed: seedFor(node.id + node.label),
            stroke,
            fill: fillColor,
            fillStyle,
          };

          const shape = buildShape(generator, node, options);
          const cx = node.x + node.width / 2;
          const cy = node.y + node.height / 2;
          const pop = interpolate(progress, [0, 1], [0.9, 1]);
          const showIcon = hasIcon(node.icon) || hasIllustration(node.icon);
          const label = labels.get(node.id)!;

          const blockHeight = label.lines.length * label.fontSize * 1.24;
          const iconSize = showIcon ? Math.min(48, node.height - blockHeight - 34) : 0;
          const stackHeight = blockHeight + (showIcon ? iconSize + 14 : 0);
          const top = cy - stackHeight / 2;
          const firstBaseline =
            top + (showIcon ? iconSize + 14 : 0) + label.fontSize * 0.82;

          return (
            <g
              key={node.id}
              opacity={progress}
              transform={`translate(${cx} ${cy}) scale(${pop}) translate(${-cx} ${-cy})`}
            >
              {shape.sets.map((set, j) => {
                const hatch = set.type === "fillSketch";
                return (
                  <path
                    key={j}
                    d={generator.opsToPath(set)}
                    stroke={set.type === "fillPath" ? "none" : hatch ? hatchStroke : stroke}
                    strokeWidth={hatch ? theme.fillWeight : 2.8}
                    fill={set.type === "fillPath" ? fillColor : "none"}
                    opacity={hatch ? 0.5 : 1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}

              {node.icon && hasIllustration(node.icon) ? (
                <Illustration
                  name={node.icon}
                  x={cx}
                  y={top + iconSize / 2}
                  size={iconSize}
                  color={stroke}
                />
              ) : showIcon && node.icon ? (
                <Icon
                  name={node.icon}
                  x={cx}
                  y={top + iconSize / 2}
                  color={stroke}
                  size={iconSize * 0.78}
                />
              ) : null}

              {label.lines.map((line, li) => (
                <text
                  key={li}
                  x={cx}
                  y={firstBaseline + li * label.fontSize * 1.24}
                  fill={theme.ink}
                  fontSize={label.fontSize}
                  textAnchor="middle"
                  fontFamily={theme.fontFamily}
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const ArrowHead: React.FC<{
  generator: ReturnType<typeof useRoughGenerator>;
  route: Route;
  size: number;
  colour: string;
  width: number;
  seed: number;
  opacity: number;
}> = ({ generator, route, size, colour, width, seed, opacity }) => {
  const tip = route.end;
  const spread = 0.42;

  const wing = (sign: number) => ({
    x: tip.x - Math.cos(route.angle + sign * spread) * size,
    y: tip.y - Math.sin(route.angle + sign * spread) * size,
  });

  const left = wing(-1);
  const right = wing(1);

  const drawn = generator.linearPath(
    [
      [left.x, left.y],
      [tip.x, tip.y],
      [right.x, right.y],
    ],
    {
      ...HAND_DRAWN,
      roughness: 0.7,
      bowing: 0.3,
      preserveVertices: true,
      seed,
      stroke: colour,
      strokeWidth: width * 1.05,
    },
  );

  return (
    <g opacity={opacity}>
      {drawn.sets.map((set, j) => (
        <path
          key={j}
          d={generator.opsToPath(set)}
          stroke={colour}
          strokeWidth={width * 1.05}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
};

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

export { NODE_MARGIN };
