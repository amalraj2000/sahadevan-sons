import { db } from "./db";
import type { Role } from "./rbac";

export type AdminRow = { id: number; name: string; email: string; role: Role; canEditSettings: boolean; isActive: boolean; createdAt: string; updatedAt: string };
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

/** Never selects password_hash. */
export async function listAdmins(): Promise<AdminRow[]> {
  const r = await db().execute("SELECT id, name, email, role, can_edit_settings, is_active, created_at, updated_at FROM admins ORDER BY created_at");
  return r.rows.map((x) => ({
    id: Number(x.id), name: String(x.name), email: String(x.email), role: x.role as Role,
    canEditSettings: !!x.can_edit_settings, isActive: !!x.is_active, createdAt: String(x.created_at), updatedAt: String(x.updated_at),
  }));
}

export async function createAdmin(a: { name: string; email: string; passwordHash: string; role: Role; canEditSettings: boolean }): Promise<"ok" | "email_taken"> {
  try {
    await db().execute({
      sql: "INSERT INTO admins (name, email, password_hash, role, can_edit_settings) VALUES (?,?,?,?,?)",
      args: [a.name, a.email.toLowerCase(), a.passwordHash, a.role, +(a.canEditSettings || a.role === "super_admin")],
    });
    return "ok";
  } catch (e) {
    if (String(e).includes("UNIQUE")) return "email_taken";
    throw e;
  }
}

/**
 * Atomically changes role / active flag. Refuses (returns "last_super_admin") if it would leave
 * zero active Super Admins — the guard is inside the UPDATE so concurrent requests can't race past it.
 */
export async function updateAdminAccess(id: number, change: { role?: Role; isActive?: boolean; canEditSettings?: boolean }): Promise<"ok" | "not_found" | "last_super_admin"> {
  const cur = (await db().execute({ sql: "SELECT role, is_active FROM admins WHERE id = ?", args: [id] })).rows[0];
  if (!cur) return "not_found";
  const newRole = change.role ?? (cur.role as Role);
  const newActive = change.isActive ?? !!cur.is_active;
  const wasActiveSuper = cur.role === "super_admin" && !!cur.is_active;
  const staysActiveSuper = newRole === "super_admin" && newActive;
  const guard = wasActiveSuper && !staysActiveSuper
    ? " AND (SELECT COUNT(*) FROM admins WHERE role='super_admin' AND is_active=1 AND id != ?) > 0" : "";
  const canEdit = change.canEditSettings === undefined ? null : +change.canEditSettings;
  const r = await db().execute({
    sql: `UPDATE admins SET role=?, is_active=?,
      can_edit_settings = CASE WHEN ?='super_admin' THEN 1 ELSE COALESCE(?, can_edit_settings) END,
      session_version = session_version + CASE WHEN role != ? OR is_active != ? THEN 1 ELSE 0 END,
      updated_at=${NOW} WHERE id=?${guard}`,
    args: [newRole, +newActive, newRole, canEdit, newRole, +newActive, id, ...(guard ? [id] : [])],
  });
  return r.rowsAffected > 0 ? "ok" : "last_super_admin";
}

export async function setAdminPassword(id: number, passwordHash: string) {
  await db().execute({ sql: `UPDATE admins SET password_hash=?, session_version=session_version+1, updated_at=${NOW} WHERE id=?`, args: [passwordHash, id] });
}
