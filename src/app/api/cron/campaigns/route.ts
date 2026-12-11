import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { processDueCampaigns } from "@/services/campaign";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Vercel cron / manual trigger: activates due scheduled campaigns and
// advances every in-flight campaign by one batch of messages.
// Auth: Authorization: Bearer <CRON_SECRET> (Vercel injects this automatically).
async function handle(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const secret = env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    // Hobby plan allows only one cron invocation per day, so each run drains
    // as many queued messages as fit inside the function's time budget.
    // For faster delivery, point an external cron (e.g. cron-job.org) at this
    // endpoint every few minutes with `Authorization: Bearer $CRON_SECRET`.
    const deadline = Date.now() + 50_000;
    type Round = { processed: number; remaining: number; finished: boolean };
    let results = (await processDueCampaigns(40)) as Round[];
    while (Date.now() < deadline && results.some((r) => r.remaining > 0)) {
      const next = (await processDueCampaigns(40)) as Round[];
      results = next;
      if (!next.some((r) => r.processed > 0)) break;
    }
    return NextResponse.json({ ok: true, results });
  } catch (e) {
    console.error("campaign cron error", e);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
