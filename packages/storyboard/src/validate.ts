import { SUPPORTED_MERMAID_KEYWORDS, type Storyboard } from "./schema.ts";

export function findProblems(storyboard: Storyboard): string[] {
  const problems: string[] = [];

  if (storyboard.scenes.length === 0) {
    problems.push("The storyboard has no scenes.");
  }

  const seenSceneIds = new Set<string>();
  for (const scene of storyboard.scenes) {
    if (seenSceneIds.has(scene.id)) {
      problems.push(`Duplicate scene id "${scene.id}" — scene ids must be unique.`);
    }
    seenSceneIds.add(scene.id);

    if (scene.narration.trim() === "") {
      problems.push(`Scene "${scene.id}" has empty narration.`);
    }

    problems.push(...findVisualProblems(scene.id, scene.visual));
  }

  return problems;
}

function findMermaidProblems(sceneId: string, diagram: string): string[] {
  const firstWord = diagram.trim().split(/[\s\n]/)[0] ?? "";
  if (diagram.trim() === "") {
    return [`Scene "${sceneId}" has an empty mermaid diagram.`];
  }
  if (diagram.includes("```")) {
    return [
      `Scene "${sceneId}" wrapped its mermaid diagram in a code fence. Provide the diagram source alone.`,
    ];
  }
  if (!SUPPORTED_MERMAID_KEYWORDS.some((keyword) => firstWord.startsWith(keyword))) {
    return [
      `Scene "${sceneId}" starts its mermaid diagram with "${firstWord}". It must start with one of: ${SUPPORTED_MERMAID_KEYWORDS.join(", ")}.`,
    ];
  }
  return [];
}

function findVisualProblems(sceneId: string, visual: Storyboard["scenes"][number]["visual"]): string[] {
  const problems: string[] = [];

  if (visual.type === "diagram") {
    const ids = new Set<string>();
    for (const node of visual.nodes) {
      if (ids.has(node.id)) {
        problems.push(`Scene "${sceneId}" has duplicate diagram node id "${node.id}".`);
      }
      ids.add(node.id);
    }
    for (const edge of visual.edges) {
      if (!ids.has(edge.from)) {
        problems.push(
          `Scene "${sceneId}" has an edge from unknown node "${edge.from}". Known nodes: ${[...ids].join(", ")}.`,
        );
      }
      if (!ids.has(edge.to)) {
        problems.push(
          `Scene "${sceneId}" has an edge to unknown node "${edge.to}". Known nodes: ${[...ids].join(", ")}.`,
        );
      }
    }
  }

  if (visual.type === "mermaid") {
    problems.push(...findMermaidProblems(sceneId, visual.diagram));
  }

  if (visual.type === "chart") {
    const labels = new Set<string>();
    for (const point of visual.data) {
      if (labels.has(point.label)) {
        problems.push(`Scene "${sceneId}" has duplicate chart label "${point.label}".`);
      }
      labels.add(point.label);
      if (!Number.isFinite(point.value)) {
        problems.push(`Scene "${sceneId}" has a non-finite chart value for "${point.label}".`);
      }
    }
    if (visual.chartType === "donut" && visual.data.some((p) => p.value < 0)) {
      problems.push(`Scene "${sceneId}" uses a donut chart with negative values, which cannot be drawn.`);
    }
  }

  if (visual.type === "code") {
    const lineCount = visual.code.split("\n").length;
    for (const highlight of visual.highlights) {
      if (highlight.fromLine > highlight.toLine) {
        problems.push(
          `Scene "${sceneId}" has a highlight with fromLine ${highlight.fromLine} after toLine ${highlight.toLine}.`,
        );
      }
      if (highlight.toLine > lineCount) {
        problems.push(
          `Scene "${sceneId}" highlights line ${highlight.toLine} but the code is only ${lineCount} lines long.`,
        );
      }
    }
  }

  return problems;
}
