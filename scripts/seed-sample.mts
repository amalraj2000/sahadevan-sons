// Optional: loads clearly-marked SAMPLE data (categories + products) for development only.
// Prices/stock are placeholders, NOT the shop's real inventory. Delete them from /admin/products before launch.
import { scriptClient } from "./env.mts";
import { runMigrations } from "../lib/migrations.ts";

const cats = ["Fruits & Vegetables", "Rice, Flour & Grains", "Dairy & Eggs", "Snacks & Biscuits", "Beverages", "Cooking Oil & Masala", "Personal Care", "Cleaning & Household", "Frozen Foods", "Other Essentials"];
const samples: [string, string, string, number][] = [
  ["Banana (Nendran)", "1 kg", cats[0], 6000], ["Tomato", "500 g", cats[0], 3000], ["Onion", "1 kg", cats[0], 4000],
  ["Matta Rice", "5 kg", cats[1], 35000], ["Wheat Atta", "1 kg", cats[1], 5500],
  ["Milk", "500 ml", cats[2], 2800], ["Eggs", "6 pcs", cats[2], 4200],
  ["Marie Biscuits", "250 g", cats[3], 3000], ["Banana Chips", "200 g", cats[3], 6000],
  ["Tea Powder", "250 g", cats[4], 14000], ["Coconut Oil", "1 litre", cats[5], 28000], ["Sambar Powder", "100 g", cats[5], 7500],
  ["Bath Soap", "100 g", cats[6], 4000], ["Dishwash Liquid", "500 ml", cats[7], 11000], ["Frozen Peas", "500 g", cats[8], 9000], ["Candles", "Pack of 10", cats[9], 6000],
];
const c = scriptClient();
await runMigrations(c);
for (const [i, name] of cats.entries()) {
  await c.execute({ sql: "INSERT OR IGNORE INTO categories (name, slug, display_order) VALUES (?,?,?)", args: [name, name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), i] });
}
for (const [i, [name, unit, cat, price]] of samples.entries()) {
  const cid = Number((await c.execute({ sql: "SELECT id FROM categories WHERE name = ?", args: [cat] })).rows[0].id);
  const slug = `sample-${(name + "-" + unit).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  await c.execute({ sql: "INSERT OR IGNORE INTO products (name, slug, category_id, unit_label, price_paise, display_order, is_sample) VALUES (?,?,?,?,?,?,1)", args: [name, slug, cid, unit, price, i] });
}
console.log("Sample categories and products loaded (marked is_sample).");
