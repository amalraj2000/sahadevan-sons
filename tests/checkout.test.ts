import { describe, expect, it } from "vitest";
import { customerSchema } from "@/lib/checkout";
import { buildOrderMessage, normalizeWhatsappNumber, whatsappUrl } from "@/lib/whatsapp";
import { prepareOrder } from "@/lib/order";
import type { CatalogRepository } from "@/lib/products/repository";
import type { StoreSettings } from "@/lib/products/types";

const valid = { name: "Anu K", phone: "98765 43210", house: "12A", street: "Thondayad", landmark: "", instructions: "" };
const settings: StoreSettings = { storeName: "Sahadevan & Sons", whatsappNumber: "919876500000", contactPhone: null, address: null, deliveryArea: null, deliveryInstructions: null, deliveryChargePaise: null, minimumOrderPaise: null, currencySymbol: "₹", updatedAt: "" };

function repo(products: Record<number, { price: number; inStock?: boolean; max?: number | null }>): CatalogRepository {
  return {
    getOrderableProducts: async (ids: number[]) =>
      new Map(ids.filter((i) => products[i]).map((i) => [i, { id: i, name: `P${i}`, description: null, categoryId: 1, imageUrl: null, unitLabel: "1 kg", pricePaise: products[i].price, originalPricePaise: null, inStock: products[i].inStock ?? true, maxQuantity: products[i].max ?? null, isSample: false }])),
  } as unknown as CatalogRepository;
}

describe("customer validation", () => {
  it("accepts and normalises a valid customer", () => {
    const r = customerSchema.safeParse(valid);
    expect(r.success && r.data.phone).toBe("9876543210");
  });
  it("rejects bad phone and missing address", () => {
    expect(customerSchema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, house: "" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
  });
});

describe("whatsapp", () => {
  it("normalises the number to digits with 91", () => {
    expect(normalizeWhatsappNumber("+91 98765-43210")).toBe("919876543210");
    expect(normalizeWhatsappNumber("9876543210")).toBe("919876543210");
    expect(normalizeWhatsappNumber("abc")).toBeNull();
  });
  it("builds a readable, correctly encoded message", () => {
    const c = customerSchema.parse(valid);
    const msg = buildOrderMessage({ storeName: "Sahadevan & Sons", customer: c, lines: [{ name: "Rice", unitLabel: "5 kg", unitPricePaise: 35000, quantity: 1 }, { name: "Milk", unitLabel: "1 litre", unitPricePaise: 6000, quantity: 2 }], subtotalPaise: 47000, totalPaise: 47000 });
    expect(msg).toContain("NEW ORDER - SAHADEVAN & SONS");
    expect(msg).toContain("1. Rice 5 kg x 1 = ₹350.00");
    expect(msg).toContain("2. Milk 1 litre x 2 = ₹120.00");
    expect(msg).toContain("Total Items: 3");
    expect(msg).toContain("Order Subtotal: ₹470.00");
    const url = whatsappUrl("919876500000", msg);
    expect(url.startsWith("https://wa.me/919876500000?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe(msg);
    expect(url).not.toContain("\n");
  });
});

describe("prepareOrder (server-side revalidation)", () => {
  const item = (productId: number, quantity: number, expectedPricePaise: number) => ({ productId, quantity, expectedPricePaise });
  it("ignores client totals and uses DB prices", async () => {
    const r = await prepareOrder({ customer: valid, items: [item(1, 2, 10000)] }, repo({ 1: { price: 10000 } }), settings);
    expect(r.ok && r.subtotalPaise).toBe(20000);
  });
  it("blocks empty orders", async () => {
    expect((await prepareOrder({ customer: valid, items: [] }, repo({}), settings)).ok).toBe(false);
  });
  it("flags changed prices and returns refreshed lines", async () => {
    const r = await prepareOrder({ customer: valid, items: [item(1, 1, 5000)] }, repo({ 1: { price: 6000 } }), settings);
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.issues?.[0].kind).toBe("price_changed"); expect(r.refreshed?.[0].unitPricePaise).toBe(6000); }
  });
  it("flags unavailable / unknown products", async () => {
    const r = await prepareOrder({ customer: valid, items: [item(1, 1, 100), item(2, 1, 100)] }, repo({ 1: { price: 100, inStock: false } }), settings);
    expect(!r.ok && r.issues?.map((i) => i.kind)).toEqual(["unavailable", "unavailable"]);
  });
  it("caps to stock", async () => {
    const r = await prepareOrder({ customer: valid, items: [item(1, 5, 100)] }, repo({ 1: { price: 100, max: 2 } }), settings);
    expect(!r.ok && r.issues?.[0].kind).toBe("quantity_reduced");
  });
  it("enforces configured minimum and requires a WhatsApp number", async () => {
    const r = await prepareOrder({ customer: valid, items: [item(1, 1, 100)] }, repo({ 1: { price: 100 } }), { ...settings, minimumOrderPaise: 50000 });
    expect(r.ok).toBe(false);
    const n = await prepareOrder({ customer: valid, items: [item(1, 1, 100)] }, repo({ 1: { price: 100 } }), { ...settings, whatsappNumber: null });
    expect(n.ok).toBe(false);
  });
});
