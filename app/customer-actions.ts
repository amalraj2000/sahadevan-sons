"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { catalog, settingsRepo } from "@/lib/products";
import { createCustomerSession, destroyCustomerSession, getCustomer } from "@/lib/auth/customer";
import { clientIp } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/ratelimit";
import { addAddress, deleteAddress, getAddress, listAddresses, updateCustomerName, upsertCustomerByPhone } from "@/lib/customers";
import { addressSchema, fieldErrors, phoneSchema, placeOrderSchema } from "@/lib/checkout";
import { priceCart, type OrderIssue, type PreparedLine } from "@/lib/order";
import { createOrder, getCustomerOrder } from "@/lib/orders";
import { buildOrderMessage, normalizeWhatsappNumber, whatsappUrl } from "@/lib/whatsapp";

export type CustState = { error?: string; ok?: string; fieldErrors?: Record<string, string> } | null;

const safeNext = (n: unknown) => (typeof n === "string" && /^\/(?!\/)[\w\-/?=&%.]*$/.test(n) ? n : "/");

export async function loginCustomerAction(_: CustState, f: FormData): Promise<CustState> {
  try {
    const phone = phoneSchema.safeParse(String(f.get("phone") ?? ""));
    if (!phone.success) return { error: "Enter a valid 10-digit mobile number.", fieldErrors: { phone: "Enter a valid 10-digit mobile number" } };
    const name = String(f.get("name") ?? "").trim().slice(0, 80);
    if (!(await rateLimit(`clogin-ip:${await clientIp()}`, 30, 900)) || !(await rateLimit(`clogin:${phone.data}`, 15, 900))) return { error: "Too many attempts. Please wait a few minutes." };
    const id = await upsertCustomerByPhone(phone.data, name);
    await createCustomerSession(id);
  } catch (e) {
    console.error("customer login failed", e);
    return { error: "Couldn't sign you in. Please check your connection and try again." };
  }
  redirect(safeNext(f.get("next")));
}

export async function logoutCustomerAction() {
  await destroyCustomerSession();
  redirect("/");
}

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; whatsappUrl: string | null }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; issues?: OrderIssue[]; refreshed?: PreparedLine[]; needLogin?: boolean };

export async function placeOrderAction(raw: unknown): Promise<PlaceOrderResult> {
  try {
    const me = await getCustomer();
    if (!me) return { ok: false, error: "Please sign in with your phone number to place the order.", needLogin: true };
    if (!(await rateLimit(`order:${me.id}`, 20, 600))) return { ok: false, error: "Too many orders in a short time. Please wait a few minutes." };

    const parsed = placeOrderSchema.safeParse(raw);
    if (!parsed.success) {
      const fe = fieldErrors(parsed.error);
      return { ok: false, error: fe["items"] ?? "Please check the highlighted fields.", fieldErrors: fe };
    }
    const input = parsed.data;

    let house: string, street: string, landmark: string | null;
    if (input.addressId) {
      const a = await getAddress(me.id, input.addressId); // only the customer's own addresses
      if (!a) return { ok: false, error: "That saved address was not found. Please choose another." };
      ({ house, street, landmark } = a);
    } else if (input.address) {
      house = input.address.house; street = input.address.street; landmark = input.address.landmark || null;
    } else {
      return { ok: false, error: "Please add a delivery address.", fieldErrors: { house: "Enter house name or number" } };
    }

    const settings = await settingsRepo.getSettings();
    const priced = await priceCart(input.items, catalog, settings);
    if (!priced.ok) return priced;

    const orderNumber = await createOrder({
      customerId: me.id, name: input.name, phone: me.phone, house, street, landmark, instructions: input.instructions || null,
      lines: priced.lines, subtotalPaise: priced.subtotalPaise, deliveryPaise: priced.deliveryPaise, totalPaise: priced.totalPaise,
    });
    if (!me.name) await updateCustomerName(me.id, input.name);
    if (!input.addressId && input.address) {
      const existing = await listAddresses(me.id);
      if (!existing.some((a) => a.house === house && a.street === street)) await addAddress(me.id, { label: input.address.label, house, street, landmark });
    }
    revalidatePath("/admin/orders"); revalidatePath("/admin");

    // Build the WhatsApp message (customer, address, items, total) for the shop's number.
    const saved = await getCustomerOrder(me.id, orderNumber);
    const wa = normalizeWhatsappNumber(settings.whatsappNumber) ?? normalizeWhatsappNumber(process.env.DEFAULT_WHATSAPP_NUMBER);
    const url = saved && wa
      ? whatsappUrl(wa, buildOrderMessage({
          storeName: settings.storeName, orderNumber,
          customer: { name: saved.customerName, phone: saved.customerPhone, house: saved.house, street: saved.street, landmark: saved.landmark, instructions: saved.instructions },
          lines: saved.items!, subtotalPaise: saved.subtotalPaise, deliveryPaise: saved.deliveryPaise, totalPaise: saved.totalPaise, symbol: settings.currencySymbol,
        }))
      : null;
    return { ok: true, orderNumber, whatsappUrl: url };
  } catch (e) {
    console.error("placeOrder failed", e);
    return { ok: false, error: "We couldn't place your order. Please check your connection and try again." };
  }
}

export async function addAddressAction(_: CustState, f: FormData): Promise<CustState> {
  const me = await getCustomer();
  if (!me) return { error: "Please sign in." };
  const p = addressSchema.safeParse({ label: f.get("label") || "Home", house: f.get("house"), street: f.get("street"), landmark: f.get("landmark") ?? "" });
  if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(p.error) };
  if ((await listAddresses(me.id)).length >= 10) return { error: "You can save up to 10 addresses. Delete one first." };
  await addAddress(me.id, { label: p.data.label, house: p.data.house, street: p.data.street, landmark: p.data.landmark || null });
  revalidatePath("/account");
  return { ok: "Address saved." };
}

export async function deleteAddressAction(id: number) {
  const me = await getCustomer();
  if (!me) return;
  await deleteAddress(me.id, id);
  revalidatePath("/account");
}

export async function updateAccountAction(_: CustState, f: FormData): Promise<CustState> {
  const me = await getCustomer();
  if (!me) return { error: "Please sign in." };
  const name = z.string().trim().min(2).max(80).safeParse(f.get("name"));
  if (!name.success) return { error: "Enter your name.", fieldErrors: { name: "Enter your name" } };
  await updateCustomerName(me.id, name.data);
  revalidatePath("/account");
  return { ok: "Saved." };
}
