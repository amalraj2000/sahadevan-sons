import type { Client } from "@libsql/client";

export const MIGRATIONS: { id: string; statements: string[] }[] = [
  {
    id: "001_init",
    statements: [
      `CREATE TABLE admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin','admin')),
        can_edit_settings INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        session_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE TABLE categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        image_url TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE TABLE products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
        image_url TEXT,
        unit_label TEXT NOT NULL DEFAULT '',
        price_paise INTEGER NOT NULL CHECK (price_paise >= 0),
        original_price_paise INTEGER CHECK (original_price_paise IS NULL OR original_price_paise >= 0),
        stock_quantity INTEGER CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
        is_available INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        display_order INTEGER NOT NULL DEFAULT 0,
        is_sample INTEGER NOT NULL DEFAULT 0,
        external_product_id TEXT,
        locked_fields TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE INDEX idx_products_name ON products(name COLLATE NOCASE)`,
      `CREATE INDEX idx_products_category ON products(category_id)`,
      `CREATE INDEX idx_products_active_order ON products(is_active, display_order)`,
      `CREATE UNIQUE INDEX idx_products_external ON products(external_product_id) WHERE external_product_id IS NOT NULL`,
      `CREATE INDEX idx_categories_active_order ON categories(is_active, display_order)`,
      `CREATE TABLE store_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        store_name TEXT NOT NULL DEFAULT 'Sahadevan & Sons',
        whatsapp_number TEXT,
        contact_phone TEXT,
        address TEXT,
        delivery_area TEXT,
        delivery_instructions TEXT,
        delivery_charge_paise INTEGER CHECK (delivery_charge_paise IS NULL OR delivery_charge_paise >= 0),
        minimum_order_paise INTEGER CHECK (minimum_order_paise IS NULL OR minimum_order_paise >= 0),
        currency_symbol TEXT NOT NULL DEFAULT '₹',
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_by_admin_id INTEGER REFERENCES admins(id) ON DELETE SET NULL
      )`,
      `INSERT INTO store_settings (id) VALUES (1)`,
      `CREATE TABLE images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mime TEXT NOT NULL,
        data BLOB NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE TABLE rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_start INTEGER NOT NULL
      )`,
    ],
  },
  {
    id: "002_customers_orders",
    statements: [
      `CREATE TABLE customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        last_login_at TEXT
      )`,
      `CREATE TABLE addresses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
        label TEXT NOT NULL DEFAULT 'Home',
        house TEXT NOT NULL,
        street TEXT NOT NULL,
        landmark TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE INDEX idx_addresses_customer ON addresses(customer_id)`,
      `CREATE TABLE orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT NOT NULL UNIQUE,
        customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        address_house TEXT NOT NULL,
        address_street TEXT NOT NULL,
        address_landmark TEXT,
        instructions TEXT,
        subtotal_paise INTEGER NOT NULL,
        delivery_paise INTEGER NOT NULL DEFAULT 0,
        total_paise INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','packed','out_for_delivery','delivered','cancelled')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`,
      `CREATE INDEX idx_orders_customer ON orders(customer_id)`,
      `CREATE INDEX idx_orders_status_created ON orders(status, created_at)`,
      `CREATE TABLE order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        unit_label TEXT NOT NULL DEFAULT '',
        unit_price_paise INTEGER NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        line_total_paise INTEGER NOT NULL,
        image_url TEXT
      )`,
      `CREATE INDEX idx_order_items_order ON order_items(order_id)`,
    ],
  },
];

export async function runMigrations(c: Client): Promise<string[]> {
  await c.execute(`CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  await c.execute("PRAGMA foreign_keys = ON");
  const done = new Set((await c.execute("SELECT id FROM _migrations")).rows.map((r) => String(r.id)));
  const applied: string[] = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    await c.batch([...m.statements.map((sql) => ({ sql, args: [] })), { sql: "INSERT INTO _migrations (id) VALUES (?)", args: [m.id] }], "write");
    applied.push(m.id);
  }
  return applied;
}
