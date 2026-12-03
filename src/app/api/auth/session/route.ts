import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, logAuthEvent, ADMIN_ROLES } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { isDbConfigured, isSupabaseConfigured, isServiceRoleConfigured } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const emailSchema = {
  safeParse(body: unknown) {
    const b = body as { accessToken?: unknown; scope?: unknown };
    if (typeof b?.accessToken !== "string" || b.accessToken.length < 20 || b.accessToken.length > 8192) {
      return { success: false as const };
    }
    return {
      success: true as const,
      data: {
        accessToken: b.accessToken,
        scope: b.scope === "admin" ? ("admin" as const) : ("customer" as const),
      },
    };
  },
};

// Exchanges a Supabase Auth access token (obtained client-side via email OTP)
// for an app session. The token is verified server-side — the client never
// decides who it is.
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rl = rateLimit(`emailsession:${ip}`, 20, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = emailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid session token" }, { status: 400 });
  }

  if (!isDbConfigured || !isSupabaseConfigured || !isServiceRoleConfigured) {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }

  // Verify the Supabase access token with the auth server.
  let supabaseUserId: string;
  let email: string;
  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase.auth.getUser(parsed.data.accessToken);
    if (error || !data.user?.email || !data.user.id) {
      return NextResponse.json({ error: "Invalid or expired sign-in token." }, { status: 401 });
    }
    supabaseUserId = data.user.id;
    email = data.user.email.toLowerCase();
  } catch {
    return NextResponse.json({ error: "Could not verify sign-in." }, { status: 502 });
  }

  // Find or create the app profile. Prefer the immutable Supabase user id;
  // fall back to email for profiles created before this link existed.
  let profile = await prisma.profile.findUnique({ where: { supabaseId: supabaseUserId } });
  if (!profile) {
    profile = await prisma.profile.findUnique({ where: { email } });
    if (profile) {
      profile = await prisma.profile.update({
        where: { id: profile.id },
        data: { supabaseId: supabaseUserId },
      });
    }
  }
  if (!profile) {
    profile = await prisma.profile.create({
      data: {
        email,
        supabaseId: supabaseUserId,
        roles: { create: { role: "CUSTOMER" } },
      },
    });
  }
  await prisma.profileRole.upsert({
    where: { profileId_role: { profileId: profile.id, role: "CUSTOMER" } },
    create: { profileId: profile.id, role: "CUSTOMER" },
    update: {},
  });

  if (parsed.data.scope === "admin") {
    const roles = await prisma.profileRole.findMany({ where: { profileId: profile.id } });
    if (!roles.some((r) => ADMIN_ROLES.includes(r.role))) {
      await logAuthEvent("ADMIN_LOGIN_DENIED", email, profile.id);
      return NextResponse.json(
        { error: "This account is not registered as an admin." },
        { status: 403 }
      );
    }
  }

  await createSession(profile.id);
  await logAuthEvent(parsed.data.scope === "admin" ? "ADMIN_LOGIN" : "LOGIN", email, profile.id);

  return NextResponse.json({
    ok: true,
    profile: { id: profile.id, email: profile.email, fullName: profile.fullName },
  });
}
