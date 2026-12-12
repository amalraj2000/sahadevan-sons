export type Role = "super_admin" | "admin";
export type Permission = "catalog:write" | "settings:write" | "admins:manage";

export type Actor = { id: number; role: Role; canEditSettings: boolean; isActive: boolean };

export function can(actor: Actor | null | undefined, perm: Permission): boolean {
  if (!actor || !actor.isActive) return false;
  if (actor.role === "super_admin") return true;
  switch (perm) {
    case "catalog:write":
      return true;
    case "settings:write":
      return actor.canEditSettings;
    case "admins:manage":
      return false;
  }
}
