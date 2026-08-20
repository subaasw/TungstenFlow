import { isVoiceId, VOICES } from "@repo/storyboard";
import { NextResponse } from "next/server";
import { startJob } from "../../../../lib/jobs";

const MAX_ITEMS = 50;
const MAX_TOPIC_LENGTH = 300;
const MAX_AUDIENCE_LENGTH = 120;

type Item = { topic: string; audience?: string; voice?: string };

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const { items, audience: sharedAudience, voice: sharedVoice } = (body ?? {}) as {
    items?: unknown;
    audience?: unknown;
    voice?: unknown;
  };

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { error: "Provide items: an array of { topic } objects, or plain topic strings." },
      { status: 400 },
    );
  }

  if (items.length > MAX_ITEMS) {
    return NextResponse.json(
      { error: `A batch may contain at most ${MAX_ITEMS} topics.` },
      { status: 400 },
    );
  }

  const defaultAudience =
    typeof sharedAudience === "string" && sharedAudience.trim() !== ""
      ? sharedAudience.trim().slice(0, MAX_AUDIENCE_LENGTH)
      : "a second-year computer science student";

  const defaultVoice =
    typeof sharedVoice === "string" && isVoiceId(sharedVoice) ? sharedVoice : VOICES[0].id;

  const accepted: { id: string; topic: string }[] = [];
  const rejected: { index: number; topic: unknown; reason: string }[] = [];

  items.forEach((raw, index) => {
    const item: Item =
      typeof raw === "string" ? { topic: raw } : ((raw ?? {}) as Item);

    if (typeof item.topic !== "string" || item.topic.trim().length < 3) {
      rejected.push({ index, topic: item.topic, reason: "topic must be at least 3 characters" });
      return;
    }

    if (item.topic.length > MAX_TOPIC_LENGTH) {
      rejected.push({
        index,
        topic: item.topic.slice(0, 40),
        reason: `topic must be under ${MAX_TOPIC_LENGTH} characters`,
      });
      return;
    }

    const job = startJob({
      topic: item.topic.trim(),
      audience:
        typeof item.audience === "string" && item.audience.trim() !== ""
          ? item.audience.trim().slice(0, MAX_AUDIENCE_LENGTH)
          : defaultAudience,
      voice: typeof item.voice === "string" && isVoiceId(item.voice) ? item.voice : defaultVoice,
    });

    accepted.push({ id: job.id, topic: job.topic });
  });

  return NextResponse.json(
    { accepted, rejected, queued: accepted.length },
    { status: accepted.length > 0 ? 202 : 400 },
  );
}
