// Optional: loads clearly-marked SAMPLE data (categories + products) for development only.
// Prices/stock are placeholders, NOT the shop's real inventory. Delete them from /admin/products before launch.
import { scriptClient } from "./env.mts";
import { runMigrations } from "../lib/migrations.ts";

const cats = ["Fruits & Vegetables", "Rice, Flour & Grains", "Dairy & Eggs", "Snacks & Biscuits", "Beverages", "Cooking Oil & Masala", "Personal Care", "Cleaning & Household", "Frozen Foods", "Other Essentials"];
const samples: [string, string, number, number][] = [
  // [name, unit, category index, price in paise]
  ["Banana (Nendran)", "1 kg", 0, 6000], ["Tomato", "500 g", 0, 3000], ["Onion", "1 kg", 0, 4000], ["Potato", "1 kg", 0, 3500], ["Carrot", "500 g", 0, 4000],
  ["Green Chilli", "100 g", 0, 1500], ["Coconut", "1 pc", 0, 3500], ["Apple", "1 kg", 0, 18000], ["Cucumber", "500 g", 0, 2500], ["Lemon", "250 g", 0, 3000],
  ["Matta Rice", "5 kg", 1, 35000], ["Wheat Atta", "1 kg", 1, 5500], ["Basmati Rice", "1 kg", 1, 12000], ["Toor Dal", "500 g", 1, 8500], ["Rava (Sooji)", "500 g", 1, 3500], ["Poha", "500 g", 1, 4000],
  ["Milk", "500 ml", 2, 2800], ["Eggs", "6 pcs", 2, 4200], ["Curd", "400 g", 2, 3000], ["Butter", "100 g", 2, 6000], ["Paneer", "200 g", 2, 9000],
  ["Marie Biscuits", "250 g", 3, 3000], ["Banana Chips", "200 g", 3, 6000], ["Chocolate Cream Biscuits", "120 g", 3, 3500], ["Mixture", "200 g", 3, 5500], ["Potato Chips", "90 g", 3, 2000],
  ["Tea Powder", "250 g", 4, 14000], ["Instant Coffee", "50 g", 4, 17500], ["Orange Juice", "1 litre", 4, 11000], ["Soda", "750 ml", 4, 2500], ["Packaged Water", "1 litre", 4, 2000],
  ["Coconut Oil", "1 litre", 5, 28000], ["Sunflower Oil", "1 litre", 5, 14500], ["Sambar Powder", "100 g", 5, 7500], ["Chilli Powder", "100 g", 5, 6500], ["Turmeric Powder", "100 g", 5, 5000], ["Salt", "1 kg", 5, 2200],
  ["Bath Soap", "100 g", 6, 4000], ["Shampoo", "180 ml", 6, 16000], ["Toothpaste", "150 g", 6, 11000], ["Toothbrush", "1 pc", 6, 3500],
  ["Dishwash Liquid", "500 ml", 7, 11000], ["Detergent Powder", "1 kg", 7, 12000], ["Floor Cleaner", "500 ml", 7, 12500], ["Toilet Cleaner", "500 ml", 7, 9500],
  ["Frozen Peas", "500 g", 8, 9000], ["Frozen Parotta", "5 pcs", 8, 12000], ["Ice Cream Tub", "500 ml", 8, 22000],
  ["Candles", "Pack of 10", 9, 6000], ["Matchbox", "Pack of 10", 9, 1500], ["Garbage Bags", "Pack of 30", 9, 8000],
];
const c = scriptClient();
await runMigrations(c);
for (const [i, name] of cats.entries()) {
  await c.execute({ sql: "INSERT OR IGNORE INTO categories (name, slug, display_order) VALUES (?,?,?)", args: [name, name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), i] });
}
for (const [i, [name, unit, ci, price]] of samples.entries()) {
  const cid = Number((await c.execute({ sql: "SELECT id FROM categories WHERE name = ?", args: [cats[ci]] })).rows[0].id);
  const slug = `sample-${(name + "-" + unit).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  await c.execute({ sql: "INSERT OR IGNORE INTO products (name, slug, category_id, unit_label, price_paise, display_order, is_sample) VALUES (?,?,?,?,?,?,1)", args: [name, slug, cid, unit, price, i] });
}
console.log("Sample categories and products loaded (marked is_sample).");
