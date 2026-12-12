import "./env.mts";
import { scriptClient } from "./env.mts";
import { runMigrations } from "../lib/migrations.ts";
import { hashPassword, passwordProblem } from "../lib/auth/password.ts";

const name = process.env.SETUP_ADMIN_NAME?.trim();
const email = process.env.SETUP_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SETUP_ADMIN_PASSWORD;
if (!name || !email || !password) {
  console.error("Set SETUP_ADMIN_NAME, SETUP_ADMIN_EMAIL and SETUP_ADMIN_PASSWORD in the environment, then run again.");
  process.exit(1);
}
const problem = passwordProblem(password);
if (problem) { console.error(problem); process.exit(1); }

const c = scriptClient();
await runMigrations(c);
const existing = await c.execute("SELECT COUNT(*) n FROM admins WHERE role='super_admin' AND is_active=1");
if (Number(existing.rows[0].n) > 0 && process.env.FORCE !== "1") {
  console.error("An active Super Admin already exists. Create more admins from /admin/admins (or set FORCE=1).");
  process.exit(1);
}
await c.execute({
  sql: "INSERT INTO admins (name, email, password_hash, role, can_edit_settings) VALUES (?,?,?,'super_admin',1)",
  args: [name, email, await hashPassword(password)],
});
console.log(`Super Admin created: ${email}\nNow remove SETUP_ADMIN_* from your environment/.env.local.`);
