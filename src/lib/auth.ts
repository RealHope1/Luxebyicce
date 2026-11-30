import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isDbConfigured } from "@/lib/env";
import { generateToken, sha256 } from "@/lib/security";
import type { Profile, UserRole } from "@prisma/client";

const SESSION_COOKIE = "lx_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export async function createSession(profileId: string): Promise<void> {
  const token = generateToken(48);
  const tokenHash = sha256(token);
  const hdrs = await headers();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      profileId,
      expiresAt,
      ip: hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: hdrs.get("user-agent")?.slice(0, 300) ?? null,
    },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session
      .updateMany({
        where: { tokenHash: sha256(token), revokedAt: null },
        data: { revokedAt: new Date() },
      })
      .catch(() => {});
  }
  store.delete(SESSION_COOKIE);
}

export async function getCurrentProfile(): Promise<(Profile & { roles: { role: UserRole }[] }) | null> {
  if (!isDbConfigured) return null;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let session;
  try {
    session = await prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { profile: { include: { roles: true } } },
    });
  } catch {
    return null;
  }

  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (session.profile.suspended) return null;
  return session.profile;
}

export function hasRole(profile: { roles: { role: UserRole }[] }, roles: UserRole[]): boolean {
  return profile.roles.some((r) => roles.includes(r.role));
}

export const ADMIN_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "STORE_ADMIN",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
  "CUSTOMER_SUPPORT",
];

export async function requireAdmin(): Promise<Profile & { roles: { role: UserRole }[] }> {
  const profile = await getCurrentProfile();
  if (!profile || !hasRole(profile, ADMIN_ROLES)) redirect("/admin/login?next=/admin");
  return profile;
}

export async function requireCustomer(): Promise<Profile & { roles: { role: UserRole }[] }> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login?next=/account");
  return profile;
}

export async function logAuthEvent(
  event: string,
  phone?: string,
  profileId?: string | null
): Promise<void> {
  const hdrs = await headers().catch(() => null);
  await prisma.authenticationEvent
    .create({
      data: {
        event,
        phone: phone ?? null,
        profileId: profileId ?? null,
        ip: hdrs?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: hdrs?.get("user-agent")?.slice(0, 300) ?? null,
      },
    })
    .catch(() => {});
}

export async function logAudit(
  actorId: string | null,
  actorRole: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>
): Promise<void> {
  const hdrs = await headers().catch(() => null);
  await prisma.auditLog
    .create({
      data: {
        actorId,
        actorRole,
        action,
        entity,
        entityId: entityId ?? null,
        metadata: metadata as object,
        ip: hdrs?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      },
    })
    .catch(() => {});
}
