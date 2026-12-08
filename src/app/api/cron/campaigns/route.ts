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
    const results = await processDueCampaigns(40);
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
