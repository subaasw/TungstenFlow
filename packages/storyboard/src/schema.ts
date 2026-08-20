import { z } from "zod";
import { FILL_STYLES, MODES, PALETTE_NAMES, SKETCHINESS } from "./palettes.ts";

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const FPS = 30;

export const ILLUSTRATION_NAMES = ["tree","brain","heart","lightbulb","book","cloud","database","rocket","key","lock","magnifier","clock","scales","funnel","person","gear","server","shield","stairs","bridge"] as const;

export type IllustrationName = (typeof ILLUSTRATION_NAMES)[number];

export const ICON_NAMES = [
  "activity", "alert-triangle", "archive", "award", "bar-chart", "bell", "book",
  "box", "check-circle", "clock", "cloud", "code", "cpu", "database", "eye",
  "file-text", "filter", "folder", "gitBranch", "globe", "grid", "hard-drive",
  "hash", "key", "layers", "link", "lock", "mail", "map-pin", "monitor",
  "package", "play", "refresh-cw", "search", "send", "server", "settings",
  "share-2", "shield", "shuffle", "sliders", "smartphone", "target", "terminal",
  "trending-up", "user", "users", "wifi", "x-circle", "zap",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export const drawCommandSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("rect"),
    x: z.number(),
    y: z.number(),
    w: z.number(),
    h: z.number(),
  }),
  z.object({
    op: z.literal("ellipse"),
    cx: z.number(),
    cy: z.number(),
    rx: z.number(),
    ry: z.number(),
  }),
  z.object({
    op: z.literal("line"),
    x1: z.number(),
    y1: z.number(),
    x2: z.number(),
    y2: z.number(),
  }),
  z.object({
    op: z.literal("path"),
    d: z.string().describe("SVG path data"),
  }),
  z.object({
    op: z.literal("text"),
    x: z.number(),
    y: z.number(),
    value: z.string(),
    size: z.number().optional(),
  }),
]);

export const visualSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("title"),
    heading: z.string(),
    subtext: z.string().optional(),
  }),
  z.object({
    type: z.literal("diagram"),
    layout: z
      .enum(["flow", "row", "column", "radial", "hierarchy"])
      .optional()
      .describe(
        "flow = left-to-right pipeline; row/column = a simple list; radial = one hub with satellites; hierarchy = a tree fanning downward",
      ),
    nodes: z
      .array(
        z.object({
          id: z.string(),
          label: z.string().max(28),
          icon: z
            .string()
            .optional()
            .describe(`icon name, one of: ${ICON_NAMES.join(", ")}`),
          shape: z
            .enum(["rect", "ellipse", "diamond", "hexagon"])
            .optional()
            .describe("diamond for decisions, ellipse for start/end, hexagon for stores"),
          accent: z
            .boolean()
            .optional()
            .describe("true for the one or two nodes the narration emphasises"),
        }),
      )
      .min(2)
      .max(8),
    edges: z.array(
      z.object({
        from: z.string().describe("id of the source node"),
        to: z.string().describe("id of the target node"),
        label: z.string().max(20).optional(),
        style: z.enum(["solid", "dashed", "thick"]).optional(),
      }),
    ),
  }),
  z.object({
    type: z.literal("bullets"),
    items: z
      .array(
        z.object({
          text: z.string(),
          emphasis: z
            .enum([
              "none",
              "underline",
              "circle",
              "box",
              "highlight",
              "strike-through",
              "crossed-off",
              "bracket",
            ])
            .describe(
              "hand-drawn annotation: highlight to stress a point, strike-through or crossed-off for a misconception being corrected, bracket to group",
            ),
        }),
      )
      .min(1)
      .max(6),
  }),
  z.object({
    type: z.literal("code"),
    language: z.string(),
    code: z.string(),
    steps: z
      .array(z.string())
      .max(4)
      .optional()
      .describe(
        "later revisions of the same snippet; the view morphs from `code` through each step, so keep unchanged lines identical",
      ),
    highlights: z
      .array(
        z.object({
          fromLine: z.number().int().min(1).describe("1-indexed, inclusive"),
          toLine: z.number().int().min(1).describe("1-indexed, inclusive"),
        }),
      )
      .describe("line ranges emphasised as the narration reaches them"),
  }),
  z.object({
    type: z.literal("illustration"),
    subject: z
      .string()
      .describe(`the object to draw, one of: ${ILLUSTRATION_NAMES.join(", ")}`),
    caption: z.string().max(60).describe("a few words naming what is drawn"),
    detail: z.string().max(90).optional().describe("one supporting line, if it helps"),
  }),
  z.object({
    type: z.literal("chart"),
    chartType: z.enum(["bar", "line", "scatter", "donut"]),
    data: z
      .array(z.object({ label: z.string(), value: z.number() }))
      .min(2)
      .max(12),
    xLabel: z.string().optional(),
    yLabel: z.string().optional(),
  }),
  z.object({
    type: z.literal("mermaid"),
    diagram: z
      .string()
      .describe(
        "mermaid source, starting with a diagram keyword such as flowchart, graph, or sequenceDiagram",
      ),
  }),
  z.object({
    type: z.literal("custom"),
    commands: z
      .array(drawCommandSchema)
      .min(1)
      .describe(
        `freeform drawing on a ${VIDEO_WIDTH}x${VIDEO_HEIGHT} canvas, origin top-left`,
      ),
  }),
]);

export const SUPPORTED_MERMAID_KEYWORDS = [
  "flowchart",
  "graph",
  "sequenceDiagram",
  "classDiagram",
  "stateDiagram",
  "stateDiagram-v2",
  "erDiagram",
  "journey",
  "gantt",
  "pie",
  "mindmap",
  "timeline",
] as const;

export const sceneSchema = z.object({
  id: z.string().describe("short unique slug, e.g. 'intro' or 'hashing'"),
  narration: z
    .string()
    .describe("what the narrator says over this scene; drives its duration"),
  visual: visualSchema,
});

export const designSchema = z.object({
  palette: z
    .enum(PALETTE_NAMES)
    .describe("pick the palette whose mood matches the topic, not always the same one"),
  fillStyle: z
    .enum(FILL_STYLES)
    .describe("how filled shapes are shaded; vary this between videos"),
  sketchiness: z.enum(SKETCHINESS).describe("how loose the hand-drawn lines are"),
  mode: z
    .enum(MODES)
    .default("light")
    .describe("light for explainers and tutorials, dark for launches, security, and infra"),
});

export const storyboardSchema = z.object({
  title: z.string(),
  design: designSchema,
  audience: z.string().describe("who this is pitched at, e.g. 'second-year CS student'"),
  scenes: z.array(sceneSchema).min(1).max(40),
});

export type WordTiming = {
  text: string;
  startSec: number;
  endSec: number;
};

export type TimedScene = Scene & {
  audioPath: string;
  durationInFrames: number;
  captions: WordTiming[];
};

export type TimedStoryboard = Omit<Storyboard, "scenes"> & {
  runId: string;
  fps: number;
  scenes: TimedScene[];
};

export type DrawCommand = z.infer<typeof drawCommandSchema>;
export type Visual = z.infer<typeof visualSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Storyboard = z.infer<typeof storyboardSchema>;

export {
  MODES,
  PALETTES,
  PALETTE_NAMES,
  ROUGHNESS,
  contrastRatio,
  paletteFor,
  type Mode,
  type Palette,
  type FillStyle,
  type Sketchiness,
} from "./palettes.ts";
