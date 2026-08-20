import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useReveal } from "./useReveal";
import { useTheme } from "./theme";

type Props = Extract<Visual, { type: "bullets" }> & { captions: WordTiming[] };

export const BulletsScene: React.FC<Props> = ({ items, captions }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const generator = useRoughGenerator();
  const reveal = useReveal(captions, items.length);

  const rowHeight = 130;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        fontFamily: theme.fontFamily,
        justifyContent: "center",
        padding: "0 160px",
      }}
    >
      {items.map((item, i) => {
        const start = reveal.at(i);
        const appear = reveal.progress(i);
        const annotate = interpolate(frame, [start + fps * 0.4, start + fps * 1.0], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        if (appear === 0) return null;

        const textWidth = Math.min(width - 400, item.text.length * 26 + 40);
        const annotation = buildAnnotation(theme, generator, item.emphasis, item.text, textWidth);

        return (
          <div
            key={i}
            style={{
              height: rowHeight,
              display: "flex",
              alignItems: "center",
              opacity: appear,
              transform: `translateX(${interpolate(appear, [0, 1], [-30, 0])}px)`,
            }}
          >
            <span style={{ fontSize: 52, color: theme.accent, marginRight: 28 }}>▸</span>

            <div style={{ position: "relative" }}>
              {annotation ? (
                <svg
                  width={textWidth + 60}
                  height={110}
                  style={{
                    position: "absolute",
                    left: -30,
                    top: -30,
                    pointerEvents: "none",
                    zIndex: 0,
                    clipPath: `inset(0 ${100 - annotate * 100}% 0 0)`,
                  }}
                >
                  {annotation.sets.map((set, j) => {
                    const filled = set.type === "fillPath" || set.type === "fillSketch";
                    return (
                      <path
                        key={j}
                        d={generator.opsToPath(set)}
                        stroke={filled ? theme.accentSoft : theme.accent}
                        strokeWidth={filled ? 8 : 4}
                        fill={set.type === "fillPath" ? theme.accentSoft : "none"}
                      />
                    );
                  })}
                </svg>
              ) : null}

              <span
                style={{
                  position: "relative",
                  zIndex: 1,
                  fontSize: 52,
                  color: theme.ink,
                }}
              >
                {item.text}
              </span>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

function buildAnnotation(
  theme: ReturnType<typeof useTheme>,
  generator: ReturnType<typeof useRoughGenerator>,
  emphasis: Props["items"][number]["emphasis"],
  key: string,
  textWidth: number,
) {
  const options = { ...HAND_DRAWN, seed: seedFor(key), stroke: theme.accent, strokeWidth: 4 };

  if (emphasis === "underline") {
    return generator.line(28, 94, 30 + textWidth, 90, options);
  }
  if (emphasis === "box") {
    return generator.rectangle(20, 32, textWidth + 22, 58, options);
  }
  if (emphasis === "circle") {
    return generator.ellipse(30 + textWidth / 2, 61, textWidth + 62, 96, options);
  }
  if (emphasis === "highlight") {
    return generator.rectangle(24, 36, textWidth + 14, 50, {
      ...options,
      stroke: "transparent",
      fill: theme.accentSoft,
      fillStyle: "solid",
      fillWeight: 6,
    });
  }
  if (emphasis === "strike-through") {
    return generator.line(24, 63, 30 + textWidth, 59, options);
  }
  if (emphasis === "crossed-off") {
    return generator.linearPath(
      [
        [24, 32],
        [30 + textWidth, 90],
        [30 + textWidth, 32],
        [24, 90],
      ],
      options,
    );
  }
  if (emphasis === "bracket") {
    return generator.linearPath(
      [
        [42, 30],
        [20, 30],
        [20, 92],
        [42, 92],
      ],
      options,
    );
  }
  return null;
}
