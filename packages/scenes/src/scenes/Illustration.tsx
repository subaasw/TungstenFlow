import { ILLUSTRATIONS } from "./illustrations";
import { useTheme } from "./theme";
import { HAND_DRAWN, seedFor, useRoughGenerator } from "./useRough";

export const Illustration: React.FC<{
  name: string;
  x: number;
  y: number;
  size: number;
  color?: string;
  progress?: number;
}> = ({ name, x, y, size, color, progress = 1 }) => {
  const theme = useTheme();
  const generator = useRoughGenerator();

  const illustration = ILLUSTRATIONS[name];
  if (!illustration || progress <= 0) return null;

  const inkColor = color ?? theme.ink;
  const fillFor = (key: string): string =>
    key === "paper"
      ? theme.paper
      : key === "accent"
        ? theme.accentSoft
        : key === "ink"
          ? theme.ink
          : "none";

  const scale = size / illustration.box;
  const revealed = Math.ceil(illustration.strokes.length * progress);

  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${scale})`}>
      {illustration.strokes.slice(0, revealed).map((part, index) => {
        const fillKey = part.fill ?? "none";
        const fillColor = fillFor(fillKey);
        const width = part.width ?? 2.2;

        const drawable = generator.path(part.d, {
          ...HAND_DRAWN,
          roughness: theme.roughness,
          bowing: theme.bowing,
          fillWeight: theme.fillWeight,
          hachureAngle: theme.hachureAngle,
          seed: seedFor(`${name}-${index}`),
          stroke: inkColor,
          strokeWidth: width,
          fill: fillKey === "none" ? undefined : fillColor,
          fillStyle: fillKey === "paper" ? "solid" : theme.fillStyle,
        });

        const last = index === revealed - 1;
        const partial = last ? illustration.strokes.length * progress - index : 1;

        return (
          <g
            key={index}
            style={partial < 1 ? { clipPath: `inset(0 ${(1 - partial) * 100}% 0 0)` } : undefined}
          >
            {drawable.sets.map((set, j) => {
              const isFill = set.type === "fillPath";
              const hatch = set.type === "fillSketch";
              return (
                <path
                  key={j}
                  d={generator.opsToPath(set)}
                  stroke={isFill ? "none" : hatch ? fillColor : inkColor}
                  strokeWidth={hatch ? 1.4 : width}
                  strokeLinecap="round"
                  fill={isFill ? fillColor : "none"}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
};
