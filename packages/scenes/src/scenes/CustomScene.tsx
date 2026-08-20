import type { DrawCommand, Visual, WordTiming } from "@repo/storyboard/schema";
import { getStroke } from "perfect-freehand";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useTheme } from "./theme";
import { useReveal } from "./useReveal";

type Props = Extract<Visual, { type: "custom" }> & { captions: WordTiming[] };

export const CustomScene: React.FC<Props> = ({ commands, captions }) => {
  const theme = useTheme();
  const { width, height } = useVideoConfig();
  const generator = useRoughGenerator();
  const reveal = useReveal(captions, commands.length);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.fontFamily }}>
      {/* The schema fixes the canvas at 1920x1080; viewBox scales it to the real
          frame so a storyboard renders the same at any resolution. */}
      <svg width={width} height={height} viewBox="0 0 1920 1080">
        {commands.map((command, i) => {
          const progress = reveal.progress(i);
          if (progress === 0) return null;

          return (
            <g key={i} opacity={progress}>
              <Command command={command} index={i} generator={generator} progress={progress} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Command: React.FC<{
  command: DrawCommand;
  index: number;
  generator: ReturnType<typeof useRoughGenerator>;
  progress: number;
}> = ({ command, index, generator, progress }) => {
  const theme = useTheme();
  const options = {
    ...HAND_DRAWN,
    seed: seedFor(`${command.op}-${index}`),
    stroke: theme.ink,
    strokeWidth: 3,
  };

  if (command.op === "text") {
    return (
      <text
        x={command.x}
        y={command.y}
        fill={theme.ink}
        fontSize={command.size ?? 40}
        fontFamily={theme.fontFamily}
      >
        {command.value}
      </text>
    );
  }

  if (command.op === "path") {
    const points = samplePath(command.d);
    if (points.length > 1) {
      const outline = getStroke(points.slice(0, Math.max(2, Math.ceil(points.length * progress))), {
        size: 10,
        thinning: 0.6,
        smoothing: 0.5,
        streamline: 0.5,
      });
      return <path d={toSvgPath(outline)} fill={theme.ink} />;
    }
    return <path d={command.d} stroke={theme.ink} strokeWidth={3} fill="none" />;
  }

  const drawable =
    command.op === "rect"
      ? generator.rectangle(command.x, command.y, command.w, command.h, options)
      : command.op === "ellipse"
        ? generator.ellipse(command.cx, command.cy, command.rx * 2, command.ry * 2, options)
        : generator.line(command.x1, command.y1, command.x2, command.y2, options);

  return (
    <>
      {drawable.sets.map((set, i) => (
        <path
          key={i}
          d={generator.opsToPath(set)}
          stroke={theme.ink}
          strokeWidth={3}
          fill="none"
        />
      ))}
    </>
  );
};

function samplePath(d: string): [number, number][] {
  if (typeof document === "undefined") return [];
  try {
    const element = document.createElementNS("http://www.w3.org/2000/svg", "path");
    element.setAttribute("d", d);
    const length = element.getTotalLength();
    if (!Number.isFinite(length) || length === 0) return [];

    const steps = Math.min(160, Math.max(12, Math.round(length / 8)));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const point = element.getPointAtLength((length * i) / steps);
      return [point.x, point.y] as [number, number];
    });
  } catch {
    return [];
  }
}

function toSvgPath(outline: number[][]): string {
  if (outline.length === 0) return "";
  const parts = outline.map((point, i) => `${i === 0 ? "M" : "L"}${point[0]},${point[1]}`);
  return `${parts.join(" ")} Z`;
}
