import { isVoiceId, VOICES } from "@repo/storyboard";
import { NextResponse } from "next/server";
import { startJob } from "../../../lib/jobs";

const MAX_TOPIC_LENGTH = 300;
const MAX_AUDIENCE_LENGTH = 120;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const { topic, audience, voice } = (body ?? {}) as Record<string, unknown>;

  if (typeof topic !== "string" || topic.trim().length < 3) {
    return NextResponse.json(
      { error: "Tell me what to explain (at least 3 characters)." },
      { status: 400 },
    );
  }
  if (topic.length > MAX_TOPIC_LENGTH) {
    return NextResponse.json(
      { error: `Keep the topic under ${MAX_TOPIC_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const resolvedAudience =
    typeof audience === "string" && audience.trim() !== ""
      ? audience.trim().slice(0, MAX_AUDIENCE_LENGTH)
      : "a second-year computer science student";

  const resolvedVoice =
    typeof voice === "string" && isVoiceId(voice) ? voice : VOICES[0].id;

  const job = startJob({
    topic: topic.trim(),
    audience: resolvedAudience,
    voice: resolvedVoice,
  });

  return NextResponse.json({ id: job.id }, { status: 202 });
}
