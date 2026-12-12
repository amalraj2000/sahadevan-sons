"use server";
import { catalog, settingsRepo } from "@/lib/products";
import { prepareOrder, type PrepareResult } from "@/lib/order";
import { rateLimit } from "@/lib/auth/ratelimit";
import { clientIp } from "@/lib/auth/session";

export async function prepareOrderAction(raw: unknown): Promise<PrepareResult> {
  try {
    if (!(await rateLimit(`order:${await clientIp()}`, 30, 600))) return { ok: false, error: "Too many attempts. Please wait a few minutes and try again." };
    const settings = await settingsRepo.getSettings();
    return await prepareOrder(raw, catalog, settings, process.env.DEFAULT_WHATSAPP_NUMBER);
  } catch (e) {
    console.error("prepareOrder failed", e);
    return { ok: false, error: "We couldn't reach the shop's server. Please check your connection and try again." };
  }
}
