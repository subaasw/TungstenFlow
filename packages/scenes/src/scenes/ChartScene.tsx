import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";
import { useTheme } from "./theme";
import { useReveal } from "./useReveal";

type Props = Extract<Visual, { type: "chart" }> & { captions: WordTiming[] };

export const ChartScene: React.FC<Props> = ({ chartType, data, xLabel, yLabel, captions }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const generator = useRoughGenerator();
  const reveal = useReveal(captions, Math.max(2, data.length));

  const plotLeft = 260;
  const plotTop = 200;
  const plotWidth = width - plotLeft - 220;
  const plotHeight = height - plotTop - 240;

  const maxValue = Math.max(...data.map((d) => Math.abs(d.value)), 1);

  const grow = interpolate(frame, [reveal.at(0), reveal.at(data.length - 1) + fps * 0.6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: theme.background, fontFamily: theme.fontFamily }}>
      <svg width={width} height={height}>
        {chartType !== "donut" ? (
          <Axes
            generator={generator}
            left={plotLeft}
            top={plotTop}
            width={plotWidth}
            height={plotHeight}
            xLabel={xLabel}
            yLabel={yLabel}
          />
        ) : null}

        {chartType === "bar"
          ? data.map((point, i) => {
              const slot = plotWidth / data.length;
              const barWidth = slot * 0.6;
              const full = (Math.abs(point.value) / maxValue) * plotHeight;
              const barHeight = Math.max(full * grow, 1);
              const x = plotLeft + slot * i + (slot - barWidth) / 2;
              const y = plotTop + plotHeight - barHeight;
              const colour = theme.series[i % theme.series.length]!;

              const rect = generator.rectangle(x, y, barWidth, barHeight, {
                ...HAND_DRAWN,
                seed: seedFor(point.label),
                stroke: colour,
                fill: colour,
                fillStyle: "hachure",
                hachureGap: 8,
              });

              return (
                <g key={point.label}>
                  {rect.sets.map((set, j) => (
                    <path
                      key={j}
                      d={generator.opsToPath(set)}
                      stroke={colour}
                      strokeWidth={2.5}
                      fill="none"
                    />
                  ))}
                  <text
                    x={x + barWidth / 2}
                    y={plotTop + plotHeight + 48}
                    fill={theme.ink}
                    fontSize={28}
                    textAnchor="middle"
                    fontFamily={theme.fontFamily}
                  >
                    {point.label}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={y - 14}
                    fill={theme.muted}
                    fontSize={26}
                    textAnchor="middle"
                    opacity={grow}
                    fontFamily={theme.fontFamily}
                  >
                    {point.value}
                  </text>
                </g>
              );
            })
          : null}

        {chartType === "line" || chartType === "scatter" ? (
          <LineOrScatter
            generator={generator}
            data={data}
            maxValue={maxValue}
            left={plotLeft}
            top={plotTop}
            width={plotWidth}
            height={plotHeight}
            progress={grow}
            scatter={chartType === "scatter"}
          />
        ) : null}

        {chartType === "donut" ? (
          <Donut
            generator={generator}
            data={data}
            cx={width / 2}
            cy={height / 2 + 20}
            radius={Math.min(plotHeight, plotWidth) / 2.4}
            progress={grow}
          />
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};

const Axes: React.FC<{
  generator: ReturnType<typeof useRoughGenerator>;
  left: number;
  top: number;
  width: number;
  height: number;
  xLabel?: string;
  yLabel?: string;
}> = ({ generator, left, top, width, height, xLabel, yLabel }) => {
  const theme = useTheme();
  const axis = generator.linearPath(
    [
      [left, top],
      [left, top + height],
      [left + width, top + height],
    ],
    { ...HAND_DRAWN, seed: 12345, stroke: theme.ink, strokeWidth: 3 },
  );

  return (
    <g>
      {axis.sets.map((set, i) => (
        <path key={i} d={generator.opsToPath(set)} stroke={theme.ink} strokeWidth={3} fill="none" />
      ))}
      {yLabel ? (
        <text
          x={left - 90}
          y={top + height / 2}
          fill={theme.muted}
          fontSize={28}
          textAnchor="middle"
          transform={`rotate(-90, ${left - 90}, ${top + height / 2})`}
          fontFamily={theme.fontFamily}
        >
          {yLabel}
        </text>
      ) : null}
      {xLabel ? (
        <text
          x={left + width / 2}
          y={top + height + 110}
          fill={theme.muted}
          fontSize={28}
          textAnchor="middle"
          fontFamily={theme.fontFamily}
        >
          {xLabel}
        </text>
      ) : null}
    </g>
  );
};

const LineOrScatter: React.FC<{
  generator: ReturnType<typeof useRoughGenerator>;
  data: Props["data"];
  maxValue: number;
  left: number;
  top: number;
  width: number;
  height: number;
  progress: number;
  scatter: boolean;
}> = ({ generator, data, maxValue, left, top, width, height, progress, scatter }) => {
  const theme = useTheme();
  const points = data.map((point, i) => {
    const x = left + (width / Math.max(data.length - 1, 1)) * i;
    const y = top + height - (Math.abs(point.value) / maxValue) * height;
    return { x, y, label: point.label, value: point.value };
  });

  const visible = Math.max(1, Math.ceil(points.length * progress));
  const shown = points.slice(0, visible);

  const path =
    !scatter && shown.length > 1
      ? generator.linearPath(
          shown.map((p) => [p.x, p.y] as [number, number]),
          { ...HAND_DRAWN, seed: 4242, stroke: theme.accent, strokeWidth: 4 },
        )
      : null;

  return (
    <g>
      {path?.sets.map((set, i) => (
        <path key={i} d={generator.opsToPath(set)} stroke={theme.accent} strokeWidth={4} fill="none" />
      ))}
      {shown.map((point, i) => {
        const dot = generator.circle(point.x, point.y, 26, {
          ...HAND_DRAWN,
          seed: seedFor(point.label),
          stroke: theme.series[i % theme.series.length]!,
          fill: theme.series[i % theme.series.length]!,
          fillStyle: "solid",
        });
        return (
          <g key={point.label}>
            {dot.sets.map((set, j) => (
              <path
                key={j}
                d={generator.opsToPath(set)}
                stroke={theme.series[i % theme.series.length]!}
                fill={set.type === "fillPath" ? theme.series[i % theme.series.length]! : "none"}
                strokeWidth={2}
              />
            ))}
            <text
              x={point.x}
              y={top + height + 48}
              fill={theme.ink}
              fontSize={26}
              textAnchor="middle"
              fontFamily={theme.fontFamily}
            >
              {point.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const Donut: React.FC<{
  generator: ReturnType<typeof useRoughGenerator>;
  data: Props["data"];
  cx: number;
  cy: number;
  radius: number;
  progress: number;
}> = ({ generator, data, cx, cy, radius, progress }) => {
  const theme = useTheme();
  const total = data.reduce((sum, d) => sum + Math.abs(d.value), 0) || 1;
  let angle = -Math.PI / 2;

  return (
    <g>
      {data.map((point, i) => {
        const sweep = (Math.abs(point.value) / total) * Math.PI * 2 * progress;
        const start = angle;
        angle += (Math.abs(point.value) / total) * Math.PI * 2;
        if (sweep <= 0.001) return null;

        const colour = theme.series[i % theme.series.length]!;
        const arc = generator.arc(cx, cy, radius * 2, radius * 2, start, start + sweep, true, {
          ...HAND_DRAWN,
          seed: seedFor(point.label),
          stroke: colour,
          fill: colour,
          fillStyle: "hachure",
          hachureGap: 10,
        });

        const mid = start + sweep / 2;
        return (
          <g key={point.label}>
            {arc.sets.map((set, j) => (
              <path
                key={j}
                d={generator.opsToPath(set)}
                stroke={colour}
                strokeWidth={2.5}
                fill="none"
              />
            ))}
            <text
              x={cx + Math.cos(mid) * radius * 1.25}
              y={cy + Math.sin(mid) * radius * 1.25}
              fill={theme.ink}
              fontSize={28}
              textAnchor="middle"
              fontFamily={theme.fontFamily}
            >
              {point.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};
