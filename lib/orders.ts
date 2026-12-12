import { db } from "./db";
import type { PreparedLine } from "./order";

export const ORDER_STATUSES = ["new", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = { new: "New", confirmed: "Confirmed", packed: "Packed", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" };

export type OrderItem = { id: number; productId: number | null; name: string; unitLabel: string; unitPricePaise: number; quantity: number; lineTotalPaise: number; imageUrl: string | null };
export type Order = {
  id: number; orderNumber: string; customerId: number | null; customerName: string; customerPhone: string;
  house: string; street: string; landmark: string | null; instructions: string | null;
  subtotalPaise: number; deliveryPaise: number; totalPaise: number; status: OrderStatus; createdAt: string; updatedAt: string;
  itemCount?: number; items?: OrderItem[];
};

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newOrderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rnd = Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");
  return `SS${ymd}-${rnd}`;
}

function toOrder(x: Record<string, unknown>): Order {
  return {
    id: Number(x.id), orderNumber: String(x.order_number), customerId: x.customer_id == null ? null : Number(x.customer_id),
    customerName: String(x.customer_name), customerPhone: String(x.customer_phone), house: String(x.address_house), street: String(x.address_street),
    landmark: x.address_landmark == null ? null : String(x.address_landmark), instructions: x.instructions == null ? null : String(x.instructions),
    subtotalPaise: Number(x.subtotal_paise), deliveryPaise: Number(x.delivery_paise), totalPaise: Number(x.total_paise),
    status: x.status as OrderStatus, createdAt: String(x.created_at), updatedAt: String(x.updated_at),
    itemCount: x.item_count == null ? undefined : Number(x.item_count),
  };
}

export async function createOrder(o: {
  customerId: number; name: string; phone: string; house: string; street: string; landmark: string | null; instructions: string | null;
  lines: PreparedLine[]; subtotalPaise: number; deliveryPaise: number; totalPaise: number;
}): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const number = newOrderNumber();
    try {
      await db().batch([
        {
          sql: `INSERT INTO orders (order_number, customer_id, customer_name, customer_phone, address_house, address_street, address_landmark, instructions, subtotal_paise, delivery_paise, total_paise)
                VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
          args: [number, o.customerId, o.name, o.phone, o.house, o.street, o.landmark, o.instructions, o.subtotalPaise, o.deliveryPaise, o.totalPaise],
        },
        ...o.lines.map((l) => ({
          sql: `INSERT INTO order_items (order_id, product_id, name, unit_label, unit_price_paise, quantity, line_total_paise, image_url)
                VALUES ((SELECT id FROM orders WHERE order_number = ?),?,?,?,?,?,?,?)`,
          args: [number, l.productId, l.name, l.unitLabel, l.unitPricePaise, l.quantity, l.unitPricePaise * l.quantity, l.imageUrl],
        })),
        ...o.lines.map((l) => ({
          sql: `UPDATE products SET stock_quantity = MAX(stock_quantity - ?, 0), updated_at=${NOW} WHERE id = ? AND stock_quantity IS NOT NULL`,
          args: [l.quantity, l.productId],
        })),
      ], "write");
      return number;
    } catch (e) {
      if (!String(e).includes("UNIQUE")) throw e;
    }
  }
  throw new Error("Could not allocate order number");
}

async function loadItems(orderId: number): Promise<OrderItem[]> {
  const r = await db().execute({ sql: "SELECT * FROM order_items WHERE order_id = ? ORDER BY id", args: [orderId] });
  return r.rows.map((x) => ({ id: Number(x.id), productId: x.product_id == null ? null : Number(x.product_id), name: String(x.name), unitLabel: String(x.unit_label), unitPricePaise: Number(x.unit_price_paise), quantity: Number(x.quantity), lineTotalPaise: Number(x.line_total_paise), imageUrl: x.image_url == null ? null : String(x.image_url) }));
}

const WITH_COUNT = `SELECT o.*, (SELECT COALESCE(SUM(quantity),0) FROM order_items i WHERE i.order_id = o.id) AS item_count FROM orders o`;

/** Customer-scoped: a customer can only ever load their own orders. */
export async function getCustomerOrder(customerId: number, orderNumber: string): Promise<Order | null> {
  const r = await db().execute({ sql: `${WITH_COUNT} WHERE o.order_number = ? AND o.customer_id = ?`, args: [orderNumber, customerId] });
  if (!r.rows[0]) return null;
  const o = toOrder(r.rows[0]);
  o.items = await loadItems(o.id);
  return o;
}

export async function listCustomerOrders(customerId: number): Promise<Order[]> {
  const r = await db().execute({ sql: `${WITH_COUNT} WHERE o.customer_id = ? ORDER BY o.created_at DESC LIMIT 100`, args: [customerId] });
  return r.rows.map(toOrder);
}

export async function listOrders(f: { status?: string; q?: string; customerId?: number }): Promise<Order[]> {
  const where: string[] = []; const args: (string | number)[] = [];
  if (f.status && (ORDER_STATUSES as readonly string[]).includes(f.status)) { where.push("o.status = ?"); args.push(f.status); }
  if (f.customerId) { where.push("o.customer_id = ?"); args.push(f.customerId); }
  if (f.q) { const like = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`; where.push("(o.order_number LIKE ? ESCAPE '\\' OR o.customer_name LIKE ? ESCAPE '\\' OR o.customer_phone LIKE ? ESCAPE '\\')"); args.push(like, like, like); }
  const r = await db().execute({ sql: `${WITH_COUNT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.created_at DESC LIMIT 300`, args });
  return r.rows.map(toOrder);
}

export async function getOrderById(id: number): Promise<Order | null> {
  const r = await db().execute({ sql: `${WITH_COUNT} WHERE o.id = ?`, args: [id] });
  if (!r.rows[0]) return null;
  const o = toOrder(r.rows[0]);
  o.items = await loadItems(o.id);
  return o;
}

/** Cancelling returns tracked stock. A cancelled order can't be reopened. */
export async function updateOrderStatus(id: number, status: OrderStatus): Promise<"ok" | "not_found" | "locked"> {
  const cur = (await db().execute({ sql: "SELECT status FROM orders WHERE id = ?", args: [id] })).rows[0];
  if (!cur) return "not_found";
  if (cur.status === "cancelled") return cur.status === status ? "ok" : "locked";
  const stmts = [{ sql: `UPDATE orders SET status=?, updated_at=${NOW} WHERE id=?`, args: [status, id] as (string | number)[] }];
  if (status === "cancelled") {
    stmts.push({ sql: `UPDATE products SET stock_quantity = stock_quantity + COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id = ? AND product_id = products.id),0)
      WHERE stock_quantity IS NOT NULL AND id IN (SELECT product_id FROM order_items WHERE order_id = ? AND product_id IS NOT NULL)`, args: [id, id] });
  }
  await db().batch(stmts, "write");
  return "ok";
}

export async function orderStats() {
  const c = db();
  const n = async (sql: string) => Number((await c.execute(sql)).rows[0].n);
  const [newOrders, today, customers, revenueToday] = await Promise.all([
    n("SELECT COUNT(*) n FROM orders WHERE status = 'new'"),
    n("SELECT COUNT(*) n FROM orders WHERE date(created_at, '+5 hours', '+30 minutes') = date('now', '+5 hours', '+30 minutes')"),
    n("SELECT COUNT(*) n FROM customers"),
    n("SELECT COALESCE(SUM(total_paise),0) n FROM orders WHERE status != 'cancelled' AND date(created_at, '+5 hours', '+30 minutes') = date('now', '+5 hours', '+30 minutes')"),
  ]);
  return { newOrders, today, customers, revenueTodayPaise: revenueToday };
}

/** Customer's orders with their items, loaded in two queries (no N+1). */
export async function listCustomerOrdersWithItems(customerId: number): Promise<Order[]> {
  const orders = await listCustomerOrders(customerId);
  if (!orders.length) return orders;
  const ids = orders.map((o) => o.id);
  const r = await db().execute({ sql: `SELECT * FROM order_items WHERE order_id IN (${ids.map(() => "?").join(",")}) ORDER BY id`, args: ids });
  const byOrder = new Map<number, OrderItem[]>();
  for (const x of r.rows) {
    const it: OrderItem = { id: Number(x.id), productId: x.product_id == null ? null : Number(x.product_id), name: String(x.name), unitLabel: String(x.unit_label), unitPricePaise: Number(x.unit_price_paise), quantity: Number(x.quantity), lineTotalPaise: Number(x.line_total_paise), imageUrl: x.image_url == null ? null : String(x.image_url) };
    const k = Number(x.order_id);
    byOrder.set(k, [...(byOrder.get(k) ?? []), it]);
  }
  return orders.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}
