import { FPS, type TimedStoryboard } from "@repo/storyboard/schema";

export const sampleStoryboard: TimedStoryboard = {
  title: "Every scene type",
  audience: "developer working on this repo",
  design: { palette: "notebook", mode: "light", fillStyle: "hachure", sketchiness: "natural" },
  runId: "sample",
  fps: FPS,
  scenes: [
    {
      id: "title",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 3,
      captions: [],
      visual: {
        type: "title",
        heading: "Big-O vs the Profiler",
        subtext: "What class teaches, and what work measures",
      },
    },
    {
      id: "diagram",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "diagram",
        layout: "flow",
        nodes: [
          { id: "src", label: "Source code", icon: "code", shape: "rect" },
          { id: "prof", label: "Profiler", icon: "magnifier", shape: "hexagon" },
          { id: "hot", label: "Hot path", icon: "rocket", shape: "ellipse", accent: true },
        ],
        edges: [
          { from: "src", to: "prof", label: "run" },
          { from: "prof", to: "hot", label: "reveals", style: "thick" },
        ],
      },
    },
    {
      id: "bullets",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "bullets",
        items: [
          { text: "Big-O hides the constant factor", emphasis: "underline" },
          { text: "Cache misses dominate in practice", emphasis: "circle" },
          { text: "Measure before optimising", emphasis: "box" },
        ],
      },
    },
    {
      id: "code",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "code",
        language: "ts",
        code: [
          "function sum(values: number[]) {",
          "  let total = 0;",
          "  for (const value of values) {",
          "    total += value;",
          "  }",
          "  return total;",
          "}",
        ].join("\n"),
        highlights: [{ fromLine: 3, toLine: 5 }],
      },
    },
    {
      id: "illustration",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "illustration",
        subject: "tree",
        caption: "Structure branches",
        detail: "One root, many paths to a leaf",
      },
    },
    {
      id: "chart",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "chart",
        chartType: "bar",
        data: [
          { label: "naive", value: 120 },
          { label: "indexed", value: 38 },
          { label: "cached", value: 9 },
        ],
        yLabel: "ms",
      },
    },
    {
      id: "mermaid",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "mermaid",
        diagram: [
          "flowchart TD",
          "  A[Write code] --> B{Slow?}",
          "  B -- no --> C[Ship]",
          "  B -- yes --> D[Profile]",
          "  D --> E[Fix hot path]",
          "  E --> B",
        ].join("\n"),
      },
    },
    {
      id: "custom",
      narration: "",
      audioPath: "",
      durationInFrames: FPS * 4,
      captions: [],
      visual: {
        type: "custom",
        commands: [
          { op: "rect", x: 200, y: 300, w: 420, h: 200 },
          { op: "text", x: 250, y: 420, value: "theory", size: 64 },
          { op: "line", x1: 640, y1: 400, x2: 1240, y2: 400 },
          { op: "ellipse", cx: 1500, cy: 400, rx: 230, ry: 120 },
          { op: "text", x: 1360, y: 420, value: "practice", size: 64 },
        ],
      },
    },
  ],
};
