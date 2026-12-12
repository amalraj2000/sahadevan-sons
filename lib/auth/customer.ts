import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "../db";

const COOKIE = "ss_cust";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return new TextEncoder().encode(s);
}

export type CustomerSession = { id: number; phone: string; name: string };

export async function createCustomerSession(id: number) {
  const token = await new SignJWT({ k: "customer" }).setProtectedHeader({ alg: "HS256" }).setSubject(String(id)).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE });
}

export async function destroyCustomerSession() {
  (await cookies()).delete(COOKIE);
}

export async function getCustomer(): Promise<CustomerSession | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.k !== "customer") return null;
    const r = await db().execute({ sql: "SELECT id, phone, name FROM customers WHERE id = ?", args: [Number(payload.sub)] });
    const row = r.rows[0];
    return row ? { id: Number(row.id), phone: String(row.phone), name: String(row.name) } : null;
  } catch {
    return null;
  }
}
