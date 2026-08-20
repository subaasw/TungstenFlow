import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { useVideoConfig } from "remotion";
import { arrange } from "./layout";
import { SketchGraph, type GraphEdge, type GraphNode } from "./SketchGraph";

type Props = Extract<Visual, { type: "diagram" }> & { captions: WordTiming[] };

export const DiagramScene: React.FC<Props> = ({ nodes, edges, layout, captions }) => {
  const { width, height } = useVideoConfig();

  const ids = nodes.map((node) => node.id);
  const rects = arrange(layout ?? "flow", nodes.length, edges, ids);

  const placed: GraphNode[] = nodes.map((node, i) => {
    const rect = rects[i] ?? { x: 0, y: 0, width: 290, height: 150 };
    return {
      id: node.id,
      label: node.label,
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      shape: node.shape,
      icon: node.icon,
      accent: node.accent,
    };
  });

  const graphEdges: GraphEdge[] = edges.map((edge) => ({
    from: edge.from,
    to: edge.to,
    label: edge.label,
    style: edge.style,
  }));

  return (
    <SketchGraph
      nodes={placed}
      edges={graphEdges}
      captions={captions}
      frame={{ width, height }}
    />
  );
};
