import { beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@libsql/client";
import { setDb } from "@/lib/db";
import { runMigrations } from "@/lib/migrations";
import { TursoProductRepository } from "@/lib/products/turso";
import { addAddress, getAddress, listCustomers, upsertCustomerByPhone } from "@/lib/customers";
import { createOrder, getCustomerOrder, listOrders, orderStats, updateOrderStatus } from "@/lib/orders";

let pid: number;
const repo = new TursoProductRepository();

beforeAll(async () => {
  const c = createClient({ url: "file::memory:" });
  await runMigrations(c);
  setDb(c);
  const cat = await repo.createCategory({ name: "C", description: null, imageUrl: null, displayOrder: 0, isActive: true });
  pid = await repo.createProduct({ name: "Rice", description: null, categoryId: cat, imageUrl: null, unitLabel: "5 kg", pricePaise: 35000, originalPricePaise: null, stockQuantity: 10, isAvailable: true, isActive: true, displayOrder: 0 });
});

const order = (customerId: number) => ({
  customerId, name: "Anu", phone: "9876543210", house: "12A", street: "Thondayad", landmark: null, instructions: null,
  lines: [{ productId: pid, name: "Rice", unitLabel: "5 kg", unitPricePaise: 35000, quantity: 3, imageUrl: null }],
  subtotalPaise: 105000, deliveryPaise: 0, totalPaise: 105000,
});

describe("customers & orders (real libSQL)", () => {
  it("phone-only sign-in is idempotent", async () => {
    const a = await upsertCustomerByPhone("9876543210", "Anu");
    const b = await upsertCustomerByPhone("9876543210");
    expect(b).toBe(a);
    expect((await listCustomers()).length).toBe(1);
  });

  it("stores the order with item snapshots and decrements tracked stock", async () => {
    const cid = await upsertCustomerByPhone("9876543210");
    const n = await createOrder(order(cid));
    expect(n).toMatch(/^SS\d{6}-[A-Z0-9]{4}$/);
    const o = await getCustomerOrder(cid, n);
    expect(o?.items?.[0]).toMatchObject({ name: "Rice", quantity: 3, lineTotalPaise: 105000 });
    expect(o?.totalPaise).toBe(105000);
    expect((await repo.getProduct(pid))?.stockQuantity).toBe(7);
    const stats = await orderStats();
    expect(stats.newOrders).toBe(1);
  });

  it("a customer cannot load another customer's order or address", async () => {
    const mine = await upsertCustomerByPhone("9876543210");
    const other = await upsertCustomerByPhone("9123456780");
    const n = await createOrder(order(mine));
    expect(await getCustomerOrder(other, n)).toBeNull();
    const addr = await addAddress(mine, { label: "Home", house: "1", street: "Road", landmark: null });
    expect(await getAddress(other, addr)).toBeNull();
    expect(await getAddress(mine, addr)).not.toBeNull();
  });

  it("cancelling restores stock and cannot be reopened; price snapshot survives product edits", async () => {
    const cid = await upsertCustomerByPhone("9000000001");
    const before = (await repo.getProduct(pid))!.stockQuantity!;
    const n = await createOrder(order(cid));
    expect((await repo.getProduct(pid))?.stockQuantity).toBe(before - 3);
    const o = (await listOrders({ q: n }))[0];
    expect(await updateOrderStatus(o.id, "cancelled")).toBe("ok");
    expect((await repo.getProduct(pid))?.stockQuantity).toBe(before);
    expect(await updateOrderStatus(o.id, "new")).toBe("locked");
    const p = (await repo.getProduct(pid))!;
    await repo.updateProduct(pid, { ...p, categoryId: p.categoryId, pricePaise: 99999 });
    expect((await getCustomerOrder(cid, n))?.items?.[0].unitPricePaise).toBe(35000);
  });
});

describe("pagination queries", () => {
  it("pages products and customers with correct totals", async () => {
    const cat = (await repo.listCategories())[0].id;
    for (let i = 0; i < 25; i++) await repo.createProduct({ name: `Pg ${String(i).padStart(2, "0")}`, description: null, categoryId: cat, imageUrl: null, unitLabel: "", pricePaise: 100, originalPricePaise: null, stockQuantity: null, isAvailable: true, isActive: true, displayOrder: i });
    const f = { q: "Pg " };
    expect(await repo.countProducts(f)).toBe(25);
    const p1 = await repo.listProducts({ ...f, limit: 10, offset: 0 });
    const p3 = await repo.listProducts({ ...f, limit: 10, offset: 20 });
    expect(p1.length).toBe(10); expect(p3.length).toBe(5);
    expect(new Set([...p1, ...p3].map((p) => p.id)).size).toBe(15);
    const { countCustomers, listCustomers } = await import("@/lib/customers");
    for (let i = 0; i < 12; i++) await upsertCustomerByPhone(`70000000${String(i).padStart(2, "0")}`);
    expect(await countCustomers("7000000")).toBe(12);
    expect((await listCustomers("7000000", 10, 10)).length).toBe(2);
  });
});
