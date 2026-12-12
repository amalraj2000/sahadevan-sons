import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@libsql/client";

// minimal .env.local / .env loader (no extra dependency)
for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

export function scriptClient() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL is not set (see .env.example)");
  return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
}
