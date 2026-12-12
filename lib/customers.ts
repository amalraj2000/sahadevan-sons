import { db } from "./db";

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export type Address = { id: number; label: string; house: string; street: string; landmark: string | null };
export type CustomerRow = { id: number; phone: string; name: string; createdAt: string; lastLoginAt: string | null; orderCount: number; totalSpentPaise: number };

/** Phone-only sign-in: creates the customer on first use. */
export async function upsertCustomerByPhone(phone: string, name?: string): Promise<number> {
  const c = db();
  const ex = (await c.execute({ sql: "SELECT id, name FROM customers WHERE phone = ?", args: [phone] })).rows[0];
  if (ex) {
    await c.execute({ sql: `UPDATE customers SET last_login_at=${NOW}, name = CASE WHEN name = '' AND ? != '' THEN ? ELSE name END WHERE id=?`, args: [name ?? "", name ?? "", Number(ex.id)] });
    return Number(ex.id);
  }
  const r = await c.execute({ sql: `INSERT INTO customers (phone, name, last_login_at) VALUES (?,?,${NOW})`, args: [phone, name ?? ""] });
  return Number(r.lastInsertRowid);
}

export async function updateCustomerName(id: number, name: string) {
  await db().execute({ sql: `UPDATE customers SET name=?, updated_at=${NOW} WHERE id=?`, args: [name, id] });
}

export async function listAddresses(customerId: number): Promise<Address[]> {
  const r = await db().execute({ sql: "SELECT id, label, house, street, landmark FROM addresses WHERE customer_id = ? ORDER BY id DESC", args: [customerId] });
  return r.rows.map((x) => ({ id: Number(x.id), label: String(x.label), house: String(x.house), street: String(x.street), landmark: x.landmark == null ? null : String(x.landmark) }));
}

export async function addAddress(customerId: number, a: { label: string; house: string; street: string; landmark: string | null }): Promise<number> {
  const r = await db().execute({ sql: "INSERT INTO addresses (customer_id, label, house, street, landmark) VALUES (?,?,?,?,?)", args: [customerId, a.label, a.house, a.street, a.landmark] });
  return Number(r.lastInsertRowid);
}

export async function getAddress(customerId: number, id: number): Promise<Address | null> {
  return (await listAddresses(customerId)).find((a) => a.id === id) ?? null;
}

export async function deleteAddress(customerId: number, id: number) {
  await db().execute({ sql: "DELETE FROM addresses WHERE id = ? AND customer_id = ?", args: [id, customerId] });
}

const customerWhere = (q?: string) => {
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  return { where: like ? "WHERE c.phone LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\'" : "", args: like ? [like, like] : [] };
};

export async function countCustomers(q?: string): Promise<number> {
  const { where, args } = customerWhere(q);
  return Number((await db().execute({ sql: `SELECT COUNT(*) n FROM customers c ${where}`, args })).rows[0].n);
}

export async function listCustomers(q?: string, limit = 500, offset = 0): Promise<CustomerRow[]> {
  const { where, args } = customerWhere(q);
  const r = await db().execute({
    sql: `SELECT c.id, c.phone, c.name, c.created_at, c.last_login_at,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
            (SELECT COALESCE(SUM(total_paise),0) FROM orders o WHERE o.customer_id = c.id AND o.status != 'cancelled') AS spent
          FROM customers c ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  return r.rows.map((x) => ({ id: Number(x.id), phone: String(x.phone), name: String(x.name), createdAt: String(x.created_at), lastLoginAt: x.last_login_at == null ? null : String(x.last_login_at), orderCount: Number(x.order_count), totalSpentPaise: Number(x.spent) }));
}
