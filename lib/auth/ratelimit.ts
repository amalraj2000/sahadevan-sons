import { db } from "../db";

/** Fixed-window limiter stored in the DB so it works across serverless instances. Returns true if allowed. */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const c = db();
  const r = await c.execute({ sql: "SELECT count, window_start FROM rate_limits WHERE key = ?", args: [key] });
  const row = r.rows[0];
  if (!row || now - Number(row.window_start) >= windowSec) {
    await c.execute({ sql: "INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start", args: [key, now] });
    return true;
  }
  if (Number(row.count) >= max) return false;
  await c.execute({ sql: "UPDATE rate_limits SET count = count + 1 WHERE key = ?", args: [key] });
  return true;
}

export async function resetRateLimit(key: string) {
  await db().execute({ sql: "DELETE FROM rate_limits WHERE key = ?", args: [key] });
}
