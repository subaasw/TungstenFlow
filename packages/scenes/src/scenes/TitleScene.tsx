import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useTheme } from "./theme";

type Props = Extract<Visual, { type: "title" }> & { captions: WordTiming[] };

export const TitleScene: React.FC<Props> = ({ heading, subtext }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const generator = useRoughGenerator();

  const enter = spring({ frame, fps, config: { damping: 200 } });

  const underlineProgress = interpolate(frame, [fps * 0.5, fps * 1.4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const underlineWidth = Math.min(width * 0.55, heading.length * 34);
  const underline = generator.line(0, 6, underlineWidth, 0, {
    ...HAND_DRAWN,
    seed: seedFor(heading),
    stroke: theme.accent,
    strokeWidth: 6,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        fontFamily: theme.fontFamily,
        alignItems: "center",
        justifyContent: "center",
        padding: 120,
      }}
    >
      <div
        style={{
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
          opacity: enter,
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: 96, color: theme.ink, margin: 0, lineHeight: 1.15 }}>{heading}</h1>

        <svg
          width={underlineWidth}
          height={24}
          style={{ display: "block", margin: "24px auto 0" }}
        >
          <g
            style={{
              clipPath: `inset(0 ${100 - underlineProgress * 100}% 0 0)`,
            }}
          >
            {underline.sets.map((set, i) => (
              <path key={i} d={generator.opsToPath(set)} stroke={theme.accent} strokeWidth={6} fill="none" />
            ))}
          </g>
        </svg>

        {subtext ? (
          <p
            style={{
              fontSize: 44,
              color: theme.muted,
              marginTop: 40,
              opacity: interpolate(frame, [fps * 0.6, fps * 1.2], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {subtext}
          </p>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
