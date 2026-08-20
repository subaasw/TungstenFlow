import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  useVideoConfig,
} from "remotion";
import { SketchGraph, type GraphEdge, type GraphNode } from "./SketchGraph";
import { getMermaidLayout, type MermaidLayout } from "./mermaidLayout";
import { useTheme } from "./theme";

type Props = Extract<Visual, { type: "mermaid" }> & { captions: WordTiming[] };

export const MermaidScene: React.FC<Props> = ({ diagram, captions }) => {
  const theme = useTheme();
  const { width, height } = useVideoConfig();
  const [handle] = useState(() => delayRender("Laying out mermaid diagram"));
  const [layout, setLayout] = useState<MermaidLayout | null>(null);

  useEffect(() => {
    let cancelled = false;

    getMermaidLayout(diagram)
      .then((result) => {
        if (cancelled) return;
        setLayout(result);
        continueRender(handle);
      })
      .catch((error: unknown) => cancelRender(error));

    return () => {
      cancelled = true;
    };
  }, [diagram, handle]);

  if (!layout) {
    return <AbsoluteFill style={{ backgroundColor: theme.background }} />;
  }

  const nodes: GraphNode[] = layout.nodes.map((node, index) => ({
    id: `n${index}`,
    label: node.label,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    shape: node.shape,
  }));

  const edges: GraphEdge[] = layout.edges
    .filter((edge) => edge.fromIndex >= 0 && edge.toIndex >= 0)
    .map((edge) => ({
      from: `n${edge.fromIndex}`,
      to: `n${edge.toIndex}`,
      label: edge.label,
      path: edge.d,
    }));

  return (
    <SketchGraph
      nodes={nodes}
      edges={edges}
      captions={captions}
      frame={{ width, height }}
    />
  );
};
