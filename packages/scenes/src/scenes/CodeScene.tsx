import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { codeToHtml } from "shiki";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useTheme } from "./theme";
import { useReveal } from "./useReveal";

type Props = Extract<Visual, { type: "code" }> & { captions: WordTiming[] };

const LINE_HEIGHT = 52;
const LEFT = 200;

export const CodeScene: React.FC<Props> = ({ code, language, highlights, captions }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const generator = useRoughGenerator();
  const reveal = useReveal(captions, Math.max(1, highlights.length));

  const [handle] = useState(() => delayRender("Highlighting code with shiki"));
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    codeToHtml(code, { lang: language, theme: "github-light" })
      .then((result) => {
        setHtml(result);
        continueRender(handle);
      })
      .catch((error: unknown) => {
        codeToHtml(code, { lang: "text", theme: "github-light" })
          .then((result) => {
            setHtml(result);
            continueRender(handle);
          })
          .catch(() => cancelRender(error));
      });
  }, [code, language, handle]);

  const lineCount = code.split("\n").length;
  const boxWidth = Math.min(width - LEFT * 2, 1400);
  const top = Math.max(90, (height - lineCount * LINE_HEIGHT) / 2);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.monoFamily }}>
      <div
        style={{
          position: "absolute",
          left: LEFT,
          top,
          width: boxWidth,
          fontSize: 36,
          lineHeight: `${LINE_HEIGHT}px`,
          opacity: interpolate(frame, [0, fps * 0.4], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
        dangerouslySetInnerHTML={{ __html: html ?? "" }}
      />

      <svg
        width={width}
        height={height}
        style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}
      >
        {highlights.map((highlight, i) => {
          const progress = reveal.progress(i);
          if (progress === 0) return null;

          const y = top + (highlight.fromLine - 1) * LINE_HEIGHT - 8;
          const boxHeight = (highlight.toLine - highlight.fromLine + 1) * LINE_HEIGHT + 12;

          const box = generator.rectangle(LEFT - 24, y, boxWidth + 48, boxHeight, {
            ...HAND_DRAWN,
            seed: seedFor(`hl-${highlight.fromLine}-${highlight.toLine}`),
            stroke: theme.accent,
            strokeWidth: 3.5,
          });

          return (
            <g key={i} opacity={progress} style={{ clipPath: `inset(0 ${100 - progress * 100}% 0 0)` }}>
              {box.sets.map((set, j) => (
                <path
                  key={j}
                  d={generator.opsToPath(set)}
                  stroke={theme.accent}
                  strokeWidth={3.5}
                  fill="none"
                />
              ))}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
