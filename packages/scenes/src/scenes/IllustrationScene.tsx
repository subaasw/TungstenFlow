import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Illustration } from "./Illustration";
import { useTheme } from "./theme";
import { useReveal } from "./useReveal";

type Props = Extract<Visual, { type: "illustration" }> & { captions: WordTiming[] };

export const IllustrationScene: React.FC<Props> = ({ subject, caption, detail, captions }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const reveal = useReveal(captions, 3);

  const drawProgress = interpolate(
    frame,
    [reveal.at(0), reveal.at(2) + fps * 0.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const captionIn = reveal.progress(1);
  const detailIn = reveal.progress(2);
  const size = Math.min(height * 0.52, width * 0.4);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.fontFamily }}>
      <svg width={width} height={height}>
        <Illustration
          name={subject}
          x={width / 2}
          y={height * 0.42}
          size={size}
          progress={drawProgress}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: height * 0.72,
          textAlign: "center",
          padding: "0 140px",
        }}
      >
        <div
          style={{
            fontSize: 62,
            color: theme.ink,
            opacity: captionIn,
            transform: `translateY(${interpolate(captionIn, [0, 1], [18, 0])}px)`,
          }}
        >
          {caption}
        </div>

        {detail ? (
          <div
            style={{
              fontSize: 36,
              color: theme.muted,
              marginTop: 18,
              opacity: detailIn,
            }}
          >
            {detail}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
