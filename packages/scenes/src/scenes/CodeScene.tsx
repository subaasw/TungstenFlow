import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { codeToHtml, codeToTokens } from "shiki";
import { diffLines, ease, stepAt } from "./codeSteps";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useTheme } from "./theme";
import { useReveal } from "./useReveal";

type Props = Extract<Visual, { type: "code" }> & { captions: WordTiming[] };

const LINE_HEIGHT = 52;
const BASE_FONT = 36;

function stripBackground(html: string): string {
  return html.replace(/background-color:\s*#[0-9a-fA-F]{3,8};?/g, "");
}
const LEFT = 200;

export const CodeScene: React.FC<Props> = (props) => {
  return props.steps && props.steps.length > 0 ? (
    <MorphingCode {...props} />
  ) : (
    <StaticCode {...props} />
  );
};

const StaticCode: React.FC<Props> = ({ code, language, highlights, captions }) => {
  const theme = useTheme();
  const shikiTheme = theme.mode === "dark" ? "github-dark" : "github-light";
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const generator = useRoughGenerator();
  const reveal = useReveal(captions, Math.max(1, highlights.length));

  const [handle] = useState(() => delayRender("Highlighting code with shiki"));
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    codeToHtml(code, { lang: language, theme: shikiTheme })
      .then((result) => {
        setHtml(stripBackground(result));
        continueRender(handle);
      })
      .catch((error: unknown) => {
        codeToHtml(code, { lang: "text", theme: shikiTheme })
          .then((result) => {
            setHtml(stripBackground(result));
            continueRender(handle);
          })
          .catch(() => cancelRender(error));
      });
  }, [code, language, handle, shikiTheme]);

  const lines = code.split("\n");
  const lineCount = lines.length;
  const boxWidth = Math.min(width - LEFT * 2, 1400);

  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0);
  const shrinkV = Math.min(1, (height - 180) / (lineCount * LINE_HEIGHT));
  const shrinkH = Math.min(1, boxWidth / Math.max(1, longest * BASE_FONT * 0.6));
  const shrink = Math.max(0.42, Math.min(shrinkV, shrinkH));

  const fontSize = BASE_FONT * shrink;
  const lineHeight = LINE_HEIGHT * shrink;
  const top = Math.max(72, (height - lineCount * lineHeight) / 2);

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.monoFamily }}>
      <div
        style={{
          position: "absolute",
          left: LEFT,
          top,
          width: boxWidth,
          fontSize,
          lineHeight: `${lineHeight}px`,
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

          const y = top + (highlight.fromLine - 1) * lineHeight - 8;
          const boxHeight = (highlight.toLine - highlight.fromLine + 1) * lineHeight + 12;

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

type Token = { content: string; color?: string };

const MorphingCode: React.FC<Props> = ({ code, language, steps }) => {
  const { width, height, durationInFrames } = useVideoConfig();
  const frame = useCurrentFrame();
  const theme = useTheme();
  const shikiTheme = theme.mode === "dark" ? "github-dark" : "github-light";

  const snapshots = useMemo(() => [code, ...(steps ?? [])], [code, steps]);
  const [handle] = useState(() => delayRender("highlighting code steps"));
  const [lines, setLines] = useState<Token[][][] | null>(null);

  useEffect(() => {
    Promise.all(
      snapshots.map((snapshot) =>
        codeToTokens(snapshot, { lang: language as never, theme: shikiTheme }).then((result) =>
          result.tokens.map((line) => line.map((t) => ({ content: t.content, color: t.color }))),
        ),
      ),
    )
      .then((all) => {
        setLines(all);
        continueRender(handle);
      })
      .catch((error: unknown) => cancelRender(error));
  }, [snapshots, language, shikiTheme, handle]);

  const { index, local } = stepAt(snapshots, frame / Math.max(1, durationInFrames));
  const eased = ease(local);

  const from = snapshots[index]?.split("\n") ?? [];
  const to = snapshots[index + 1]?.split("\n") ?? from;
  const states = diffLines(from, to);

  const longest = Math.max(...snapshots.map((s) => Math.max(...s.split("\n").map((l) => l.length))));
  const tallest = Math.max(...snapshots.map((s) => s.split("\n").length));

  const boxWidth = Math.min(width - LEFT * 2, 1400);
  const shrink = Math.max(
    0.42,
    Math.min(1, (height - 180) / (tallest * LINE_HEIGHT), boxWidth / Math.max(1, longest * BASE_FONT * 0.6)),
  );
  const fontSize = BASE_FONT * shrink;
  const lineHeight = LINE_HEIGHT * shrink;
  const top = Math.max(72, (height - tallest * lineHeight) / 2);

  if (!lines) return <AbsoluteFill style={{ backgroundColor: theme.background }} />;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background }}>
      <div style={{ position: "absolute", left: LEFT, top, width: boxWidth }}>
        {states.map((state, i) => {
          const start = state.from ?? state.to ?? 0;
          const end = state.to ?? state.from ?? 0;
          const y = (start + (end - start) * eased) * lineHeight;

          const enter = Math.min(1, Math.max(0, (local - 0.55) / 0.45));
          const exit = Math.min(1, Math.max(0, local / 0.45));
          const opacity = state.from === null ? enter : state.to === null ? 1 - exit : 1;
          const source = state.to === null ? index : index + 1;
          const row = state.to === null ? state.from : state.to;
          const tokens = lines[source]?.[row ?? 0] ?? [];

          return (
            <div
              key={`${state.text}-${state.from}-${state.to}-${i}`}
              style={{
                position: "absolute",
                transform: `translateY(${y}px)`,
                opacity,
                fontFamily: theme.monoFamily,
                fontSize,
                lineHeight: `${lineHeight}px`,
                whiteSpace: "pre",
              }}
            >
              {tokens.map((token, t) => (
                <span key={t} style={{ color: token.color }}>
                  {token.content}
                </span>
              ))}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
