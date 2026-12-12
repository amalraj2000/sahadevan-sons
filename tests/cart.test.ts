import { describe, expect, it } from "vitest";
import { cartReducer, computeTotals, lineTotal, parseStoredCart, type CartLine } from "@/lib/cart";
import { formatPaise, parseRupeesToPaise } from "@/lib/money";

const rice = { productId: 1, name: "Rice", unitLabel: "5 kg", unitPricePaise: 35000, imageUrl: null };
const milk = { productId: 2, name: "Milk", unitLabel: "1 litre", unitPricePaise: 6000, imageUrl: null };

describe("cart", () => {
  it("adds, increments, decrements and removes", () => {
    let c: CartLine[] = [];
    c = cartReducer(c, { type: "add", line: rice });
    c = cartReducer(c, { type: "add", line: rice });
    c = cartReducer(c, { type: "add", line: milk, quantity: 2 });
    expect(c.map((l) => l.quantity)).toEqual([2, 2]);
    c = cartReducer(c, { type: "set", productId: 1, quantity: 1 });
    expect(c[0].quantity).toBe(1);
    c = cartReducer(c, { type: "set", productId: 1, quantity: 0 });
    expect(c.map((l) => l.productId)).toEqual([2]);
    expect(cartReducer(c, { type: "remove", productId: 2 })).toEqual([]);
  });
  it("calculates line totals and subtotal in integer paise", () => {
    const c = cartReducer(cartReducer([], { type: "add", line: rice }), { type: "add", line: milk, quantity: 2 });
    expect(lineTotal(c[1])).toBe(12000);
    const t = computeTotals(c);
    expect(t).toMatchObject({ subtotalPaise: 47000, totalPaise: 47000, items: 3, deliveryPaise: 0, belowMinimum: false });
  });
  it("applies optional delivery charge and minimum only when configured", () => {
    const c = [{ ...rice, quantity: 1 }];
    expect(computeTotals(c, { deliveryChargePaise: 2000 }).totalPaise).toBe(37000);
    expect(computeTotals(c, { minimumOrderPaise: 50000 })).toMatchObject({ belowMinimum: true, shortfallPaise: 15000 });
    expect(computeTotals(c, { deliveryChargePaise: null, minimumOrderPaise: null }).totalPaise).toBe(35000);
  });
  it("caps quantity and survives corrupt storage", () => {
    expect(cartReducer([], { type: "add", line: rice, quantity: 5000 })[0].quantity).toBe(99);
    expect(parseStoredCart("not json")).toEqual([]);
    expect(parseStoredCart(JSON.stringify([{ productId: "x" }, { ...rice, quantity: 2 }])).length).toBe(1);
  });
});

describe("money", () => {
  it("formats with Indian grouping", () => {
    expect(formatPaise(12500)).toBe("₹125.00");
    expect(formatPaise(123456789)).toBe("₹12,34,567.89");
  });
  it("parses rupees to paise without float error", () => {
    expect(parseRupeesToPaise("125.5")).toBe(12550);
    expect(parseRupeesToPaise("0.29")).toBe(29);
    expect(parseRupeesToPaise("abc")).toBeNull();
    expect(parseRupeesToPaise("1.234")).toBeNull();
  });
});
