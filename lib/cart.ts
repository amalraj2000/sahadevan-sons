export type CartLine = {
  productId: number;
  name: string;
  unitLabel: string;
  unitPricePaise: number;
  imageUrl: string | null;
  quantity: number;
};

export const MAX_QTY_PER_LINE = 99;

export function lineTotal(l: Pick<CartLine, "unitPricePaise" | "quantity">): number {
  return l.unitPricePaise * l.quantity;
}

export function itemCount(lines: Pick<CartLine, "quantity">[]): number {
  return lines.reduce((n, l) => n + l.quantity, 0);
}

export function subtotal(lines: Pick<CartLine, "unitPricePaise" | "quantity">[]): number {
  return lines.reduce((n, l) => n + lineTotal(l), 0);
}

export type Charges = { deliveryChargePaise?: number | null; minimumOrderPaise?: number | null };

export function computeTotals(lines: Pick<CartLine, "unitPricePaise" | "quantity">[], charges: Charges = {}) {
  const sub = subtotal(lines);
  const delivery = charges.deliveryChargePaise && charges.deliveryChargePaise > 0 && sub > 0 ? charges.deliveryChargePaise : 0;
  const min = charges.minimumOrderPaise && charges.minimumOrderPaise > 0 ? charges.minimumOrderPaise : 0;
  return {
    subtotalPaise: sub,
    deliveryPaise: delivery,
    totalPaise: sub + delivery,
    items: itemCount(lines),
    belowMinimum: min > 0 && sub < min,
    shortfallPaise: min > 0 && sub < min ? min - sub : 0,
  };
}

export function clampQty(q: number): number {
  if (!Number.isFinite(q)) return 1;
  return Math.max(0, Math.min(MAX_QTY_PER_LINE, Math.floor(q)));
}

export type CartAction =
  | { type: "add"; line: Omit<CartLine, "quantity">; quantity?: number }
  | { type: "set"; productId: number; quantity: number }
  | { type: "remove"; productId: number }
  | { type: "replace"; lines: CartLine[] }
  | { type: "clear" };

export function cartReducer(state: CartLine[], a: CartAction): CartLine[] {
  switch (a.type) {
    case "add": {
      const q = clampQty(a.quantity ?? 1);
      if (q <= 0) return state;
      const ex = state.find((l) => l.productId === a.line.productId);
      if (ex) return state.map((l) => (l.productId === ex.productId ? { ...l, ...a.line, quantity: clampQty(l.quantity + q) } : l));
      return [...state, { ...a.line, quantity: q }];
    }
    case "set": {
      const q = clampQty(a.quantity);
      if (q <= 0) return state.filter((l) => l.productId !== a.productId);
      return state.map((l) => (l.productId === a.productId ? { ...l, quantity: q } : l));
    }
    case "remove":
      return state.filter((l) => l.productId !== a.productId);
    case "replace":
      return a.lines;
    case "clear":
      return [];
  }
}

/** Defensive parse of whatever is in localStorage. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data
      .filter((l) => l && Number.isInteger(l.productId) && Number.isInteger(l.unitPricePaise) && Number.isInteger(l.quantity) && l.quantity > 0)
      .map((l) => ({
        productId: l.productId,
        name: String(l.name ?? "").slice(0, 200),
        unitLabel: String(l.unitLabel ?? "").slice(0, 60),
        unitPricePaise: l.unitPricePaise,
        imageUrl: typeof l.imageUrl === "string" ? l.imageUrl : null,
        quantity: clampQty(l.quantity),
      }));
  } catch {
    return [];
  }
}
