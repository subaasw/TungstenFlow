import { getModel } from "@repo/ai";
import { generateObject } from "ai";
import { z } from "zod";
import { FILL_STYLES, PALETTE_NAMES } from "./palettes.ts";
import { storyboardSchema, VIDEO_HEIGHT, VIDEO_WIDTH, type Storyboard } from "./schema.ts";
import { findProblems } from "./validate.ts";
import { cacheKey, type CacheStore } from "./cache.ts";
import { research, researchPrompt } from "./research.ts";

const SCHEMA_JSON = JSON.stringify(z.toJSONSchema(storyboardSchema));

const MAX_OUTPUT_TOKENS = 24000;

export function systemPrompt(targetMinutes = 3): string {
  const targetWords = Math.round(targetMinutes * 150);
  const minScenes = Math.max(6, Math.round(targetMinutes * 5));
  const maxScenes = Math.min(40, Math.round(targetMinutes * 9));

  return `You script explainer videos that close the gap between how a topic is taught academically and how it is actually used in industry.

Design:
- Choose a "design" block that suits this specific topic. Vary it — do not reach for the same palette every time.
- Palettes: ${PALETTE_NAMES.join(", ")}. Security and infrastructure suit blueprint, slate or charcoal; nature and growth suit forest; energy and urgency suit sunset; data and precision suit mono or ocean.
- fillStyle options: ${FILL_STYLES.join(", ")}. hachure and cross-hatch read as pencil shading, dots as stipple, solid as flat colour.
- sketchiness: tight for precise technical topics, loose for playful or conceptual ones.
- mode: "light" or "dark". Every palette works in both. Pick "dark" for security, infrastructure, incidents, performance and launch topics; "light" for tutorials, explainers and beginner material.

Rules:
- Every scene's narration is what a narrator says aloud. Write it to be spoken: plain sentences, no markdown, no bullet characters, no stage directions.
- The visual carries the idea; the words point at it. Never narrate what is already on screen. Scene length comes from how long the narration takes to say.
- Pick the visual type that genuinely fits the point:
  - "title" for the opening and section breaks
  - "diagram" for structure and flow between a handful of parts. Choose the layout that matches the idea: "flow" for a pipeline, "row"/"column" for a short list, "radial" for one hub with satellites, "hierarchy" for a tree. Give every node an icon that fits its concept, a shape ("diamond" for decisions, "ellipse" for start and end points, "hexagon" for data stores, otherwise "rect"), and mark the one or two nodes the narration stresses with accent: true. Label edges only when the label adds meaning.
  - "bullets" for comparisons and summaries
  - "code" for concrete practice
  - "illustration" when a concept is best carried by a drawn object or metaphor — a tree for branching structure, a brain for memory, scales for a trade-off, a bridge for connection, stairs for progression. Prefer it over a diagram when there is one idea rather than a flow.
  - "chart" when the point is about quantities, growth, or proportion
  - "mermaid" for flows too complex for "diagram" — sequences, state machines, decision trees. Emit the diagram source alone, with no code fence.
- Use "custom" only when no other type can express the idea. Its canvas is ${VIDEO_WIDTH}x${VIDEO_HEIGHT} with the origin at the top left.
- Vary the visual types across the video. Do not make every scene a diagram, and use at least one "illustration" when a metaphor fits.
- Diagram nodes may use an illustration name in the icon field to draw a real object instead of a flat symbol.
- Diagram edges must reference node ids that exist in the same scene.
- Code highlight line numbers are 1-indexed and must fall inside the code you wrote.
- Code scenes may set "steps" to later revisions of the same snippet. The view morphs from "code" through each step, so keep unchanged lines byte-identical and change a few lines at a time. Use it to build a snippet up, not to show unrelated files.
- When researched sources are supplied with the topic, ground every figure, date and claim in them and prefer their numbers over your own recollection. Never invent a statistic.
- Open with a title scene and close by landing the practical takeaway.

Length and structure:
- Write ${targetWords} words of narration in total, spread across ${minScenes}-${maxScenes} scenes. This is a ${targetMinutes}-minute video, not a teaser; the word budget is the target, not a ceiling.
- Give each scene 2-4 sentences. Short single-sentence scenes make the video feel clipped.
- Structure it as: a hook, then 3-5 acts that each carry one idea from setup to payoff, then a takeaway. Name nothing "act" out loud; the viewer should feel the progression, not the scaffolding.
- Do not pad. If an act runs thin, split the idea into a concrete example and its consequence rather than restating it.

Respond with a single json object conforming to this JSON Schema, and nothing else:
${SCHEMA_JSON}`;
}

export async function generateStoryboard(
  topic: string,
  audience: string,
  cache?: CacheStore,
  targetMinutes = 3,
): Promise<Storyboard> {
  const grounding = await research(topic, cache);
  const prompt = `Topic: ${topic}\nAudience: ${audience}${researchPrompt(grounding)}`;
  const system = systemPrompt(targetMinutes);
  const key = cacheKey({ topic, audience, prompt: system, grounded: grounding !== null });

  const cached = await cache?.get<Storyboard>("storyboards", key);
  if (cached) {
    const problems = findProblems(cached);
    if (problems.length === 0) return cached;
  }

  const first = await generateObject({
    model: getModel(),
    schema: storyboardSchema,
    system,
    prompt,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  });

  const problems = findProblems(first.object);
  if (problems.length === 0) {
    await cache?.set("storyboards", key, first.object);
    return first.object;
  }

  const repaired = await generateObject({
    model: getModel(),
    schema: storyboardSchema,
    system,
    prompt: `${prompt}

You previously produced a storyboard with these problems:
${problems.map((p) => `- ${p}`).join("\n")}

Produce a corrected storyboard that keeps the good parts and fixes every problem listed.`,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  });

  const remaining = findProblems(repaired.object);
  if (remaining.length > 0) {
    throw new Error(
      `Storyboard still invalid after one repair attempt:\n${remaining.map((p) => `- ${p}`).join("\n")}`,
    );
  }

  await cache?.set("storyboards", key, repaired.object);
  return repaired.object;
}
