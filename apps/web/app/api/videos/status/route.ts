import { NextResponse } from "next/server";
import { listJobs } from "../../../../lib/jobs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const stage = searchParams.get("stage");
  const limit = Math.min(Number(searchParams.get("limit") ?? 100) || 100, 500);

  let jobs = listJobs();
  if (stage) jobs = jobs.filter((job) => job.stage === stage);

  const counts = listJobs().reduce<Record<string, number>>((totals, job) => {
    totals[job.stage] = (totals[job.stage] ?? 0) + 1;
    return totals;
  }, {});

  return NextResponse.json(
    { counts, jobs: jobs.slice(0, limit) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
