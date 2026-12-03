import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { logAuthEvent, getCurrentProfile } from "@/lib/auth";

export async function POST() {
  const profile = await getCurrentProfile();
  await logAuthEvent("LOGOUT", profile?.phone ?? profile?.email ?? undefined, profile?.id);
  await destroySession();
  return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_SITE_URL ?? "https://luxebyicce.vercel.app"), 303);
}
