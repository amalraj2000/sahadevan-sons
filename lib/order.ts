import { computeTotals } from "./cart";
import { orderInputSchema, fieldErrors, type OrderInput } from "./checkout";
import { buildOrderMessage, normalizeWhatsappNumber, whatsappUrl } from "./whatsapp";
import type { CatalogRepository } from "./products/repository";
import type { StoreSettings } from "./products/types";

export type OrderIssue = { productId: number; kind: "unavailable" | "price_changed" | "quantity_reduced"; message: string };
export type PreparedLine = { productId: number; name: string; unitLabel: string; unitPricePaise: number; quantity: number; imageUrl: string | null };

export type PrepareResult =
  | { ok: true; whatsappUrl: string; message: string; totalPaise: number; subtotalPaise: number; items: number }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; issues?: OrderIssue[]; refreshed?: PreparedLine[] };

/**
 * Re-prices everything from the database. The client's totals are never trusted:
 * client-sent prices are only used to detect that something changed and tell the customer.
 */
export async function prepareOrder(raw: unknown, repo: CatalogRepository, settings: StoreSettings, envWhatsapp?: string | null): Promise<PrepareResult> {
  const parsed = orderInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return { ok: false, error: fe["items"] ?? fe["_"] ?? "Please check the highlighted fields.", fieldErrors: fe };
  }
  const { customer, items } = parsed.data;

  const merged = new Map<number, { quantity: number; expected: number }>();
  for (const i of items) {
    const cur = merged.get(i.productId);
    merged.set(i.productId, { quantity: Math.min(99, (cur?.quantity ?? 0) + i.quantity), expected: i.expectedPricePaise });
  }
  const products = await repo.getOrderableProducts([...merged.keys()]);

  const issues: OrderIssue[] = [];
  const lines: PreparedLine[] = [];
  for (const [id, want] of merged) {
    const p = products.get(id);
    if (!p || !p.inStock) {
      issues.push({ productId: id, kind: "unavailable", message: `${p?.name ?? "An item"} is no longer available.` });
      continue;
    }
    let qty = want.quantity;
    if (p.maxQuantity != null && qty > p.maxQuantity) {
      qty = p.maxQuantity;
      issues.push({ productId: id, kind: "quantity_reduced", message: `Only ${p.maxQuantity} of ${p.name} in stock.` });
    }
    if (p.pricePaise !== want.expected) {
      issues.push({ productId: id, kind: "price_changed", message: `Price of ${p.name} has changed.` });
    }
    lines.push({ productId: id, name: p.name, unitLabel: p.unitLabel, unitPricePaise: p.pricePaise, quantity: qty, imageUrl: p.imageUrl });
  }
  if (issues.length) {
    return { ok: false, error: "Some items in your cart changed. We've updated your cart — please review and try again.", issues, refreshed: lines };
  }
  if (!lines.length) return { ok: false, error: "Your cart is empty." };

  const totals = computeTotals(lines, { deliveryChargePaise: settings.deliveryChargePaise, minimumOrderPaise: settings.minimumOrderPaise });
  if (totals.belowMinimum) {
    return { ok: false, error: `Minimum order is ${settings.currencySymbol}${((settings.minimumOrderPaise ?? 0) / 100).toFixed(2)}. Please add a little more.` };
  }
  const number = normalizeWhatsappNumber(settings.whatsappNumber) ?? normalizeWhatsappNumber(envWhatsapp);
  if (!number) return { ok: false, error: "Ordering is not set up yet — the shop's WhatsApp number is missing. Please call the shop." };

  const message = buildOrderMessage({
    storeName: settings.storeName, customer, lines, subtotalPaise: totals.subtotalPaise, deliveryPaise: totals.deliveryPaise, totalPaise: totals.totalPaise, symbol: settings.currencySymbol,
  });
  return { ok: true, whatsappUrl: whatsappUrl(number, message), message, totalPaise: totals.totalPaise, subtotalPaise: totals.subtotalPaise, items: totals.items };
}

export type { OrderInput };
