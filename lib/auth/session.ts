import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "../db";
import { can, type Actor, type Permission, type Role } from "../rbac";

const COOKIE = "ss_admin";
const MAX_AGE = 60 * 60 * 8; // 8 hours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}

export type AdminSession = Actor & { name: string; email: string; sessionVersion: number };

export async function createSession(adminId: number, sessionVersion: number) {
  const token = await new SignJWT({ sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(adminId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Loads the signed-in admin from the DB on every call, so deactivation/role changes apply immediately. */
export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    const r = await db().execute({ sql: "SELECT id, name, email, role, can_edit_settings, is_active, session_version FROM admins WHERE id = ?", args: [id] });
    const row = r.rows[0];
    if (!row || !row.is_active || Number(row.session_version) !== Number(payload.sv)) return null;
    return {
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      role: row.role as Role,
      canEditSettings: !!row.can_edit_settings,
      isActive: true,
      sessionVersion: Number(row.session_version),
    };
  } catch {
    return null;
  }
}

/** For pages/layouts: redirect to login if not signed in. */
export async function requireAdminPage(perm?: Permission): Promise<AdminSession> {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  if (perm && !can(s, perm)) redirect("/admin?denied=1");
  return s;
}

export class ForbiddenError extends Error {}

/** For server actions / API: throws if not authorised. Always call this at the top of every mutation. */
export async function requireAdminAction(perm?: Permission): Promise<AdminSession> {
  const s = await getSession();
  if (!s) throw new ForbiddenError("Please sign in again.");
  if (perm && !can(s, perm)) throw new ForbiddenError("You don't have permission to do that.");
  return s;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}
