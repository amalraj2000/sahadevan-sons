import { beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@libsql/client";
import { can, type Actor } from "@/lib/rbac";
import { setDb } from "@/lib/db";
import { runMigrations } from "@/lib/migrations";
import { createAdmin, listAdmins, updateAdminAccess } from "@/lib/admins";
import { safeImageUrl } from "@/lib/safe";
import { TursoProductRepository } from "@/lib/products/turso";
import { planSync } from "@/lib/products/external";

const actor = (o: Partial<Actor> = {}): Actor => ({ id: 1, role: "admin", canEditSettings: false, isActive: true, ...o });

describe("rbac", () => {
  it("admin can manage catalog but not admins; settings only if granted", () => {
    expect(can(actor(), "catalog:write")).toBe(true);
    expect(can(actor(), "admins:manage")).toBe(false);
    expect(can(actor(), "settings:write")).toBe(false);
    expect(can(actor({ canEditSettings: true }), "settings:write")).toBe(true);
  });
  it("super admin can do everything; inactive/anonymous nothing", () => {
    for (const p of ["catalog:write", "settings:write", "admins:manage"] as const) expect(can(actor({ role: "super_admin" }), p)).toBe(true);
    expect(can(actor({ role: "super_admin", isActive: false }), "catalog:write")).toBe(false);
    expect(can(null, "catalog:write")).toBe(false);
  });
});

describe("admin accounts & catalogue (real libSQL, in-memory file)", () => {
  beforeAll(async () => {
    const c = createClient({ url: "file::memory:" });
    await runMigrations(c);
    setDb(c);
  });

  it("never exposes password hashes in the list", async () => {
    await createAdmin({ name: "Root", email: "Root@x.com", passwordHash: "HASH", role: "super_admin", canEditSettings: true });
    const list = await listAdmins();
    expect(JSON.stringify(list)).not.toContain("HASH");
    expect(list[0].email).toBe("root@x.com");
  });
  it("rejects duplicate emails", async () => {
    expect(await createAdmin({ name: "Dup", email: "root@x.com", passwordHash: "h", role: "admin", canEditSettings: false })).toBe("email_taken");
  });
  it("protects the last active Super Admin from deactivation and demotion", async () => {
    const root = (await listAdmins()).find((a) => a.email === "root@x.com")!;
    expect(await updateAdminAccess(root.id, { isActive: false })).toBe("last_super_admin");
    expect(await updateAdminAccess(root.id, { role: "admin" })).toBe("last_super_admin");
    await createAdmin({ name: "Two", email: "two@x.com", passwordHash: "h", role: "super_admin", canEditSettings: true });
    expect(await updateAdminAccess(root.id, { isActive: false })).toBe("ok"); // now allowed: another super admin exists
    const two = (await listAdmins()).find((a) => a.email === "two@x.com")!;
    expect(await updateAdminAccess(two.id, { isActive: false })).toBe("last_super_admin");
  });
  it("won't delete a category with products unless they are reassigned", async () => {
    const repo = new TursoProductRepository();
    const mk = (n: string) => repo.createCategory({ name: n, description: null, imageUrl: null, displayOrder: 0, isActive: true });
    const a = await mk("A"), b = await mk("B");
    const pid = await repo.createProduct({ name: "Item", description: null, categoryId: a, imageUrl: null, unitLabel: "1 kg", pricePaise: 12345, originalPricePaise: null, stockQuantity: null, isAvailable: true, isActive: true, displayOrder: 0 });
    expect(await repo.deleteCategory(a)).toMatchObject({ ok: false, reason: "has_products", count: 1 });
    expect(await repo.deleteCategory(a, b)).toEqual({ ok: true });
    expect((await repo.getProduct(pid))?.categoryId).toBe(b);
    expect((await repo.getProduct(pid))?.pricePaise).toBe(12345);
  });
  it("hides inactive products and inactive-category products from the public catalogue", async () => {
    const repo = new TursoProductRepository();
    const c = await repo.createCategory({ name: "Hidden", description: null, imageUrl: null, displayOrder: 0, isActive: false });
    const base = { description: null, imageUrl: null, unitLabel: "", pricePaise: 100, originalPricePaise: null, stockQuantity: null, isAvailable: true, displayOrder: 0 };
    const p1 = await repo.createProduct({ ...base, name: "InHiddenCat", categoryId: c, isActive: true });
    const cats = await repo.listCategories();
    const visibleCat = cats.find((x) => x.name === "B")!.id;
    const p2 = await repo.createProduct({ ...base, name: "Inactive", categoryId: visibleCat, isActive: false });
    const p3 = await repo.createProduct({ ...base, name: "Visible", categoryId: visibleCat, isActive: true, stockQuantity: 0 });
    const names = (await repo.listPublicProducts()).map((p) => p.name);
    expect(names).not.toContain("InHiddenCat");
    expect(names).not.toContain("Inactive");
    const vis = (await repo.listPublicProducts()).find((p) => p.name === "Visible")!;
    expect(vis.inStock).toBe(false); // stock 0 => unavailable
    void p1; void p2; void p3;
  });
});

describe("safeImageUrl", () => {
  it("allows http(s) and own uploads only", () => {
    expect(safeImageUrl("https://x.com/a.jpg")).toBe("https://x.com/a.jpg");
    expect(safeImageUrl("/img/12")).toBe("/img/12");
    expect(safeImageUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeImageUrl("data:text/html;base64,AAA")).toBeUndefined();
    expect(safeImageUrl("")).toBeNull();
  });
});

describe("future external sync plan", () => {
  it("creates, respects local overrides, never touches local-only, deactivates missing", () => {
    const base = { slug: "", description: null, categoryId: 1, imageUrl: "local.jpg", unitLabel: "1 kg", originalPricePaise: null, stockQuantity: null, isAvailable: true, isActive: true, displayOrder: 0, isSample: false, createdAt: "", updatedAt: "" };
    const local = [
      { ...base, id: 1, name: "A", pricePaise: 100, externalProductId: "e1", lockedFields: ["pricePaise"] },
      { ...base, id: 2, name: "B", pricePaise: 100, externalProductId: "e2", lockedFields: [] },
      { ...base, id: 3, name: "Local only", pricePaise: 100, externalProductId: null, lockedFields: [] },
    ];
    const { ops, priceChanges } = planSync(local, [
      { externalId: "e1", name: "A", unitLabel: "1 kg", pricePaise: 999, imageUrl: null },
      { externalId: "e9", name: "New", unitLabel: "1", pricePaise: 5 },
    ]);
    expect(ops.find((o) => o.op === "create")).toBeTruthy();
    expect(ops.find((o) => o.op === "update")).toBeUndefined(); // e1 price locked, no image overwrite
    expect(ops).toContainEqual({ op: "deactivate", id: 2 });
    expect(ops.some((o) => "id" in o && o.id === 3)).toBe(false);
    expect(priceChanges).toEqual([]);
  });
});
