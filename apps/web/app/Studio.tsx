"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Voice = { id: string; label: string; accent: string; gender: string };

type Job = {
  id: string;
  stage: "planning" | "narrating" | "rendering" | "done" | "failed";
  stageProgress: number;
  detail: string;
  title?: string;
  sceneCount?: number;
  sceneTypes?: string[];
  videoUrl?: string;
  error?: string;
};

const STAGES = [
  { key: "planning", label: "Planning script" },
  { key: "narrating", label: "Recording voice" },
  { key: "rendering", label: "Rendering video" },
] as const;

const EXAMPLES = [
  "Why big-O in class differs from profiling at work",
  "How database indexes actually speed up queries",
  "What happens when you type a URL and press enter",
  "Why race conditions are hard to reproduce",
];

export function Studio({ voices }: { voices: Voice[] }) {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("a second-year computer science student");
  const [voice, setVoice] = useState(voices[0]?.id ?? "");
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  const poll = useCallback(
    (id: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const response = await fetch(`/api/videos/${id}`, { cache: "no-store" });
          if (!response.ok) throw new Error("Lost track of that job.");
          const next: Job = await response.json();
          setJob(next);
          if (next.stage === "done" || next.stage === "failed") {
            stopPolling();
            if (next.stage === "failed") setError(next.error ?? "Generation failed.");
          }
        } catch (cause) {
          stopPolling();
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }, 1000);
    },
    [stopPolling],
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (topic.trim().length < 3 || submitting) return;

    setSubmitting(true);
    setError(null);
    setJob(null);

    try {
      const response = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, audience, voice }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not start generation.");

      setJob({ id: body.id, stage: "planning", stageProgress: -1, detail: "Planning the script" });
      poll(body.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSubmitting(false);
    }
  }

  const busy = job !== null && job.stage !== "done" && job.stage !== "failed";
  const done = job?.stage === "done" && job.videoUrl;

  return (
    <main className="page">
      <header className="masthead">
        <h1>TungstenFlow</h1>
        <p>
          Turn any topic into a narrated explainer video. Closing the gap between what&rsquo;s
          taught and what the job expects.
        </p>
      </header>

      <form onSubmit={submit} className="composer">
        <label className="field">
          <span>What should the video explain?</span>
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="e.g. how database indexes actually speed up queries"
            maxLength={300}
            disabled={busy}
            autoFocus
          />
        </label>

        <div className="row">
          <label className="field">
            <span>Pitched at</span>
            <input
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              maxLength={120}
              disabled={busy}
            />
          </label>

          <label className="field narrow">
            <span>Narrator</span>
            <select value={voice} onChange={(event) => setVoice(event.target.value)} disabled={busy}>
              {voices.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label} · {option.accent} · {option.gender}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button type="submit" disabled={busy || topic.trim().length < 3}>
          {busy ? "Generating…" : "Generate video"}
        </button>

        {!job ? (
          <div className="examples">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="chip"
                onClick={() => setTopic(example)}
              >
                {example}
              </button>
            ))}
          </div>
        ) : null}
      </form>

      {job && !done ? <Progress job={job} /> : null}

      {error ? (
        <div className="panel error" role="alert">
          <strong>Something went wrong</strong>
          <p>{error}</p>
        </div>
      ) : null}

      {done ? (
        <section className="panel result">
          <h2>{job.title ?? "Your video"}</h2>
          {job.sceneTypes?.length ? (
            <p className="meta">
              {job.sceneCount} scenes · {job.sceneTypes.join(", ")}
            </p>
          ) : null}
          <video src={job.videoUrl} controls autoPlay className="player" />
          <a className="download" href={job.videoUrl} download>
            Download mp4
          </a>
        </section>
      ) : null}
    </main>
  );
}

function Progress({ job }: { job: Job }) {
  const currentIndex = STAGES.findIndex((stage) => stage.key === job.stage);

  return (
    <section className="panel progress" aria-live="polite">
      <ol className="stages">
        {STAGES.map((stage, index) => {
          const state =
            index < currentIndex ? "complete" : index === currentIndex ? "active" : "pending";
          return (
            <li key={stage.key} className={state}>
              <span className="dot" aria-hidden />
              <span>{stage.label}</span>
            </li>
          );
        })}
      </ol>

      <p className="detail">{job.detail}</p>

      <div className="bar">
        <div
          className={job.stageProgress < 0 ? "fill indeterminate" : "fill"}
          style={job.stageProgress >= 0 ? { width: `${Math.round(job.stageProgress * 100)}%` } : undefined}
        />
      </div>

      {job.title ? <p className="meta">Working title: {job.title}</p> : null}
    </section>
  );
}
