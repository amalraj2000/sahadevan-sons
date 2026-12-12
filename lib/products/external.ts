/**
 * FUTURE: external product API integration. Nothing here calls a network API.
 *
 * Plan: an ExternalProductSource adapter maps the vendor's payload to ExternalProduct;
 * planSync() compares that with local rows and returns a list of safe operations that a
 * sync job (cron/route handler, super-admin triggered) applies through TursoProductRepository.
 *
 * Rules encoded in planSync:
 *  - Match ONLY on external_product_id (never on name) -> no duplicates; unique index enforces it.
 *  - New external product -> create (inactive until it has a category + price, so nothing half-baked goes live).
 *  - Existing -> update only fields NOT in the product's `lockedFields` (local overrides win).
 *  - Missing image from the API never overwrites an existing local image.
 *  - Price changes are applied but reported in `priceChanges` so the owner can review.
 *  - Locally-created products (no external id) are never touched.
 *  - Products that disappear from the feed are deactivated (not deleted), and re-activated if they return,
 *    unless the owner deactivated them manually (locked field "isActive").
 */
import type { Product } from "./types";

export type ExternalProduct = {
  externalId: string;
  name: string;
  unitLabel: string;
  pricePaise: number;
  originalPricePaise?: number | null;
  imageUrl?: string | null;
  inStock?: boolean;
  categoryName?: string;
};

export interface ExternalProductSource {
  fetchAll(): Promise<ExternalProduct[]>;
}

export type SyncOp =
  | { op: "create"; external: ExternalProduct }
  | { op: "update"; id: number; changes: Partial<Pick<Product, "name" | "unitLabel" | "pricePaise" | "originalPricePaise" | "imageUrl" | "isAvailable" | "isActive">> }
  | { op: "deactivate"; id: number };

export function planSync(local: Product[], incoming: ExternalProduct[]) {
  const byExt = new Map(local.filter((p) => p.externalProductId).map((p) => [p.externalProductId!, p]));
  const seen = new Set<string>();
  const ops: SyncOp[] = [];
  const priceChanges: { id: number; from: number; to: number }[] = [];

  for (const e of incoming) {
    if (seen.has(e.externalId)) continue; // duplicate in feed
    seen.add(e.externalId);
    const p = byExt.get(e.externalId);
    if (!p) { ops.push({ op: "create", external: e }); continue; }
    const locked = new Set(p.lockedFields);
    const changes: Extract<SyncOp, { op: "update" }>["changes"] = {};
    if (!locked.has("name") && e.name !== p.name) changes.name = e.name;
    if (!locked.has("unitLabel") && e.unitLabel !== p.unitLabel) changes.unitLabel = e.unitLabel;
    if (!locked.has("pricePaise") && e.pricePaise !== p.pricePaise) { changes.pricePaise = e.pricePaise; priceChanges.push({ id: p.id, from: p.pricePaise, to: e.pricePaise }); }
    if (!locked.has("originalPricePaise") && (e.originalPricePaise ?? null) !== p.originalPricePaise) changes.originalPricePaise = e.originalPricePaise ?? null;
    if (!locked.has("imageUrl") && e.imageUrl && e.imageUrl !== p.imageUrl) changes.imageUrl = e.imageUrl;
    if (!locked.has("isAvailable") && e.inStock !== undefined && e.inStock !== p.isAvailable) changes.isAvailable = e.inStock;
    if (!p.isActive && !locked.has("isActive")) changes.isActive = true; // came back in the feed
    if (Object.keys(changes).length) ops.push({ op: "update", id: p.id, changes });
  }
  for (const p of byExt.values()) {
    if (!seen.has(p.externalProductId!) && p.isActive) ops.push({ op: "deactivate", id: p.id });
  }
  return { ops, priceChanges };
}
