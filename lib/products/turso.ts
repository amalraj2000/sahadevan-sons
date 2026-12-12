import type { InValue, Row } from "@libsql/client";
import { db } from "../db";
import { slugify } from "../safe";
import type { CatalogRepository, SettingsRepository } from "./repository";
import type { Category, CategoryInput, Product, ProductFilter, ProductInput, PublicCategory, PublicProduct, StoreSettings } from "./types";

const bool = (v: unknown) => Number(v) === 1;
const nn = (v: unknown) => (v == null ? null : Number(v));
const ns = (v: unknown) => (v == null ? null : String(v));

function toProduct(r: Row): Product {
  return {
    id: Number(r.id), name: String(r.name), slug: String(r.slug), description: ns(r.description),
    categoryId: Number(r.category_id), categoryName: r.category_name != null ? String(r.category_name) : undefined,
    imageUrl: ns(r.image_url), unitLabel: String(r.unit_label), pricePaise: Number(r.price_paise),
    originalPricePaise: nn(r.original_price_paise), stockQuantity: nn(r.stock_quantity),
    isAvailable: bool(r.is_available), isActive: bool(r.is_active), displayOrder: Number(r.display_order),
    isSample: bool(r.is_sample), externalProductId: ns(r.external_product_id),
    lockedFields: JSON.parse(String(r.locked_fields ?? "[]")), createdAt: String(r.created_at), updatedAt: String(r.updated_at),
  };
}
function toCategory(r: Row): Category {
  return {
    id: Number(r.id), name: String(r.name), slug: String(r.slug), description: ns(r.description), imageUrl: ns(r.image_url),
    displayOrder: Number(r.display_order), isActive: bool(r.is_active), createdAt: String(r.created_at), updatedAt: String(r.updated_at),
    productCount: r.product_count != null ? Number(r.product_count) : undefined,
  };
}
function toPublic(p: Product): PublicProduct {
  const stockOk = p.stockQuantity == null || p.stockQuantity > 0;
  return {
    id: p.id, name: p.name, description: p.description, categoryId: p.categoryId, imageUrl: p.imageUrl, unitLabel: p.unitLabel,
    pricePaise: p.pricePaise,
    originalPricePaise: p.originalPricePaise != null && p.originalPricePaise > p.pricePaise ? p.originalPricePaise : null,
    inStock: p.isAvailable && stockOk, maxQuantity: p.stockQuantity, isSample: p.isSample,
  };
}

const PRODUCT_SELECT = `SELECT p.*, c.name AS category_name FROM products p JOIN categories c ON c.id = p.category_id`;

async function uniqueSlug(table: "products" | "categories", base: string, excludeId?: number): Promise<string> {
  const root = slugify(base);
  for (let i = 0; i < 50; i++) {
    const cand = i === 0 ? root : `${root}-${i + 1}`;
    const r = await db().execute({ sql: `SELECT id FROM ${table} WHERE slug = ?`, args: [cand] });
    if (!r.rows.length || (excludeId && Number(r.rows[0].id) === excludeId)) return cand;
  }
  return `${root}-${Date.now()}`;
}

export class TursoProductRepository implements CatalogRepository {
  async listPublicCategories(): Promise<PublicCategory[]> {
    const r = await db().execute(`SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order, name`);
    return r.rows.map((x) => {
      const c = toCategory(x);
      return { id: c.id, name: c.name, slug: c.slug, description: c.description, imageUrl: c.imageUrl };
    });
  }

  async listPublicProducts(): Promise<PublicProduct[]> {
    const r = await db().execute(`${PRODUCT_SELECT} WHERE p.is_active = 1 AND c.is_active = 1 ORDER BY p.display_order, p.name COLLATE NOCASE`);
    return r.rows.map((x) => toPublic(toProduct(x)));
  }

  async getPublicProduct(id: number) {
    const r = await db().execute({ sql: `${PRODUCT_SELECT} WHERE p.id = ? AND p.is_active = 1 AND c.is_active = 1`, args: [id] });
    if (!r.rows[0]) return null;
    const p = toProduct(r.rows[0]);
    return { ...toPublic(p), categoryName: p.categoryName ?? "" };
  }

  async getOrderableProducts(ids: number[]) {
    const out = new Map<number, PublicProduct & { name: string }>();
    if (!ids.length) return out;
    const r = await db().execute({
      sql: `${PRODUCT_SELECT} WHERE p.is_active = 1 AND c.is_active = 1 AND p.id IN (${ids.map(() => "?").join(",")})`,
      args: ids,
    });
    for (const x of r.rows) {
      const p = toProduct(x);
      out.set(p.id, { ...toPublic(p), name: p.name });
    }
    return out;
  }

  private productWhere(f: ProductFilter): { where: string; args: InValue[] } {
    const where: string[] = [];
    const args: InValue[] = [];
    if (f.q) { where.push(`(p.name LIKE ? ESCAPE '\\' OR p.unit_label LIKE ? ESCAPE '\\')`); const like = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`; args.push(like, like); }
    if (f.categoryId) { where.push("p.category_id = ?"); args.push(f.categoryId); }
    if (f.status === "active") where.push("p.is_active = 1");
    else if (f.status === "inactive") where.push("p.is_active = 0");
    else if (f.status === "out") where.push("(p.is_available = 0 OR p.stock_quantity = 0)");
    return { where: where.length ? "WHERE " + where.join(" AND ") : "", args };
  }

  async listProducts(f: ProductFilter): Promise<Product[]> {
    const { where, args } = this.productWhere(f);
    const r = await db().execute({
      sql: `${PRODUCT_SELECT} ${where} ORDER BY c.display_order, p.display_order, p.name COLLATE NOCASE LIMIT ? OFFSET ?`,
      args: [...args, f.limit ?? 500, f.offset ?? 0],
    });
    return r.rows.map(toProduct);
  }

  async countProducts(f: ProductFilter): Promise<number> {
    const { where, args } = this.productWhere(f);
    const r = await db().execute({ sql: `SELECT COUNT(*) n FROM products p JOIN categories c ON c.id = p.category_id ${where}`, args });
    return Number(r.rows[0].n);
  }

  async getProduct(id: number) {
    const r = await db().execute({ sql: `${PRODUCT_SELECT} WHERE p.id = ?`, args: [id] });
    return r.rows[0] ? toProduct(r.rows[0]) : null;
  }

  async createProduct(i: ProductInput) {
    const slug = await uniqueSlug("products", `${i.name} ${i.unitLabel}`);
    const r = await db().execute({
      sql: `INSERT INTO products (name, slug, description, category_id, image_url, unit_label, price_paise, original_price_paise, stock_quantity, is_available, is_active, display_order)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [i.name, slug, i.description, i.categoryId, i.imageUrl, i.unitLabel, i.pricePaise, i.originalPricePaise, i.stockQuantity, +i.isAvailable, +i.isActive, i.displayOrder],
    });
    return Number(r.lastInsertRowid);
  }

  async updateProduct(id: number, i: ProductInput) {
    const r = await db().execute({
      sql: `UPDATE products SET name=?, description=?, category_id=?, image_url=?, unit_label=?, price_paise=?, original_price_paise=?, stock_quantity=?,
            is_available=?, is_active=?, display_order=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
      args: [i.name, i.description, i.categoryId, i.imageUrl, i.unitLabel, i.pricePaise, i.originalPricePaise, i.stockQuantity, +i.isAvailable, +i.isActive, i.displayOrder, id],
    });
    return r.rowsAffected > 0;
  }

  async setProductFlags(id: number, flags: Partial<Pick<Product, "isActive" | "isAvailable">>) {
    const sets: string[] = [];
    const args: InValue[] = [];
    if (flags.isActive !== undefined) { sets.push("is_active = ?"); args.push(+flags.isActive); }
    if (flags.isAvailable !== undefined) { sets.push("is_available = ?"); args.push(+flags.isAvailable); }
    if (!sets.length) return false;
    const r = await db().execute({ sql: `UPDATE products SET ${sets.join(", ")}, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`, args: [...args, id] });
    return r.rowsAffected > 0;
  }

  async deleteProduct(id: number) {
    return (await db().execute({ sql: "DELETE FROM products WHERE id = ?", args: [id] })).rowsAffected > 0;
  }

  async listCategories() {
    const r = await db().execute(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count FROM categories c ORDER BY c.display_order, c.name`);
    return r.rows.map(toCategory);
  }

  async getCategory(id: number) {
    const r = await db().execute({ sql: "SELECT * FROM categories WHERE id = ?", args: [id] });
    return r.rows[0] ? toCategory(r.rows[0]) : null;
  }

  async createCategory(i: CategoryInput) {
    const slug = await uniqueSlug("categories", i.name);
    const r = await db().execute({
      sql: "INSERT INTO categories (name, slug, description, image_url, display_order, is_active) VALUES (?,?,?,?,?,?)",
      args: [i.name, slug, i.description, i.imageUrl, i.displayOrder, +i.isActive],
    });
    return Number(r.lastInsertRowid);
  }

  async updateCategory(id: number, i: CategoryInput) {
    const r = await db().execute({
      sql: `UPDATE categories SET name=?, description=?, image_url=?, display_order=?, is_active=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,
      args: [i.name, i.description, i.imageUrl, i.displayOrder, +i.isActive, id],
    });
    return r.rowsAffected > 0;
  }

  async setCategoryActive(id: number, active: boolean) {
    const r = await db().execute({ sql: `UPDATE categories SET is_active=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`, args: [+active, id] });
    return r.rowsAffected > 0;
  }

  /** Refuses while products remain, unless reassignTo is given; then moves them atomically and deletes. */
  async deleteCategory(id: number, reassignTo?: number | null) {
    const c = db();
    const cat = await c.execute({ sql: "SELECT id FROM categories WHERE id = ?", args: [id] });
    if (!cat.rows.length) return { ok: false as const, reason: "not_found" as const };
    const cnt = Number((await c.execute({ sql: "SELECT COUNT(*) n FROM products WHERE category_id = ?", args: [id] })).rows[0].n);
    if (cnt > 0) {
      if (!reassignTo || reassignTo === id) return { ok: false as const, reason: "has_products" as const, count: cnt };
      const target = await c.execute({ sql: "SELECT id FROM categories WHERE id = ?", args: [reassignTo] });
      if (!target.rows.length) return { ok: false as const, reason: "has_products" as const, count: cnt };
      await c.batch([
        { sql: "UPDATE products SET category_id = ?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE category_id = ?", args: [reassignTo, id] },
        { sql: "DELETE FROM categories WHERE id = ?", args: [id] },
      ], "write");
      return { ok: true as const };
    }
    await c.execute({ sql: "DELETE FROM categories WHERE id = ?", args: [id] });
    return { ok: true as const };
  }

  async getStats() {
    const c = db();
    const n = async (sql: string) => Number((await c.execute(sql)).rows[0].n);
    const [activeProducts, categories, outOfStock] = await Promise.all([
      n("SELECT COUNT(*) n FROM products WHERE is_active = 1"),
      n("SELECT COUNT(*) n FROM categories"),
      n("SELECT COUNT(*) n FROM products WHERE is_active = 1 AND (is_available = 0 OR stock_quantity = 0)"),
    ]);
    const recent = (await c.execute(`${PRODUCT_SELECT} ORDER BY p.updated_at DESC LIMIT 6`)).rows.map(toProduct);
    return { activeProducts, categories, outOfStock, recent };
  }
}

export class TursoSettingsRepository implements SettingsRepository {
  async getSettings(): Promise<StoreSettings> {
    const r = (await db().execute("SELECT * FROM store_settings WHERE id = 1")).rows[0];
    return {
      storeName: String(r.store_name), whatsappNumber: ns(r.whatsapp_number), contactPhone: ns(r.contact_phone), address: ns(r.address),
      deliveryArea: ns(r.delivery_area), deliveryInstructions: ns(r.delivery_instructions),
      deliveryChargePaise: nn(r.delivery_charge_paise), minimumOrderPaise: nn(r.minimum_order_paise),
      currencySymbol: String(r.currency_symbol), updatedAt: String(r.updated_at),
    };
  }
  async updateSettings(s: Omit<StoreSettings, "updatedAt">, adminId: number) {
    await db().execute({
      sql: `UPDATE store_settings SET store_name=?, whatsapp_number=?, contact_phone=?, address=?, delivery_area=?, delivery_instructions=?,
            delivery_charge_paise=?, minimum_order_paise=?, currency_symbol=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'), updated_by_admin_id=? WHERE id=1`,
      args: [s.storeName, s.whatsappNumber, s.contactPhone, s.address, s.deliveryArea, s.deliveryInstructions, s.deliveryChargePaise, s.minimumOrderPaise, s.currencySymbol, adminId],
    });
  }
}
