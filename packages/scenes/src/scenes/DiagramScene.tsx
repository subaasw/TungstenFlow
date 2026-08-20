import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { useVideoConfig } from "remotion";
import { arrange, type Size } from "./layout";
import { fitLabel } from "./measure";
import { SketchGraph, type GraphEdge, type GraphNode } from "./SketchGraph";
import { useTheme } from "./theme";
import { hasIcon } from "./Icon";
import { hasIllustration } from "./illustrations";

type Props = Extract<Visual, { type: "diagram" }> & { captions: WordTiming[] };

const PAD_X = 26;
const PAD_Y = 24;
const MIN_W = 200;
const MAX_W = 420;
const MIN_H = 104;
const MAX_H = 220;

export const DiagramScene: React.FC<Props> = ({ nodes, edges, layout, captions }) => {
  const { width, height } = useVideoConfig();
  const theme = useTheme();

  const ids = nodes.map((node) => node.id);

  const sizes: Size[] = nodes.map((node) => {
    const showIcon = hasIcon(node.icon) || hasIllustration(node.icon);
    const label = fitLabel(node.label, theme.fontFamily, {
      maxWidth: MAX_W - PAD_X * 2,
      minWidth: MIN_W - PAD_X * 2,
      maxLines: showIcon ? 2 : 3,
      fontSize: 30,
      minFontSize: 18,
    });

    const iconBlock = showIcon ? 48 + 14 : 0;

    return {
      width: Math.min(MAX_W, Math.max(MIN_W, label.width + PAD_X * 2)),
      height: Math.min(MAX_H, Math.max(MIN_H, label.height + iconBlock + PAD_Y * 2)),
    };
  });

  const rects = arrange(layout ?? "flow", sizes, edges, ids);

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
