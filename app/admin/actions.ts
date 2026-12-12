"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { catalog, settingsRepo } from "@/lib/products";
import { createSession, destroySession, requireAdminAction, clientIp, ForbiddenError } from "@/lib/auth/session";
import { hashPassword, verifyPassword, passwordProblem } from "@/lib/auth/password";
import { rateLimit, resetRateLimit } from "@/lib/auth/ratelimit";
import { createAdmin, setAdminPassword, updateAdminAccess } from "@/lib/admins";
import { parseRupeesToPaise } from "@/lib/money";
import { safeImageUrl } from "@/lib/safe";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";
import { ORDER_STATUSES, updateOrderStatus, type OrderStatus } from "@/lib/orders";

export type FormState = { error?: string; ok?: string; fieldErrors?: Record<string, string> } | null;

const fail = (error: string, fieldErrors?: Record<string, string>): FormState => ({ error, fieldErrors });
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const flag = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";

async function guarded(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    // redirect() throws a special error that must propagate
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    if (e instanceof ForbiddenError) return fail(e.message);
    console.error("admin action failed", e);
    return fail("Something went wrong on our side. Please try again.");
  }
}

// ───────────── auth ─────────────
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword("not-a-real-password"));

export async function loginAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    const email = str(f, "email").toLowerCase();
    const password = String(f.get("password") ?? "");
    if (!email || !password) return fail("Enter your email and password.");
    const ip = await clientIp();
    const ipKey = `login-ip:${ip}`;
    const acctKey = `login:${email}`;
    if (!(await rateLimit(ipKey, 20, 900)) || !(await rateLimit(acctKey, 6, 900))) return fail("Too many attempts. Please wait 15 minutes and try again.");

    const r = await db().execute({ sql: "SELECT id, password_hash, is_active, session_version FROM admins WHERE email = ?", args: [email] });
    const row = r.rows[0];
    const ok = await verifyPassword(password, row ? String(row.password_hash) : await getDummyHash()); // same cost whether or not the user exists
    if (!row || !ok || !row.is_active) return fail("Incorrect email or password.");
    await resetRateLimit(acctKey);
    await createSession(Number(row.id), Number(row.session_version));
    redirect("/admin");
  });
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

// ───────────── images ─────────────
export async function uploadImageAction(f: FormData): Promise<{ url?: string; error?: string }> {
  try {
    await requireAdminAction("catalog:write");
    const file = f.get("file");
    if (!(file instanceof File) || file.size === 0) return { error: "Choose an image file." };
    if (file.size > 1_000_000) return { error: "Image must be under 1 MB. Please use a smaller photo." };
    const buf = new Uint8Array(await file.arrayBuffer());
    let mime: string | null = null;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) mime = "image/jpeg";
    else if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) mime = "image/png";
    else if (buf[0] === 0x52 && buf[1] === 0x49 && buf[8] === 0x57 && buf[9] === 0x45) mime = "image/webp";
    if (!mime) return { error: "Only JPG, PNG or WebP images are allowed." };
    const r = await db().execute({ sql: "INSERT INTO images (mime, data) VALUES (?, ?)", args: [mime, buf] });
    return { url: `/img/${Number(r.lastInsertRowid)}` };
  } catch (e) {
    return { error: e instanceof ForbiddenError ? e.message : "Upload failed. Please try again." };
  }
}

// ───────────── products ─────────────
const productSchema = z.object({
  name: z.string().trim().min(2, "Enter the product name").max(120),
  description: z.string().trim().max(1000),
  categoryId: z.coerce.number().int().positive("Choose a category"),
  unitLabel: z.string().trim().max(40),
  displayOrder: z.coerce.number().int().min(0).max(100000),
});

function parseProduct(f: FormData) {
  const p = productSchema.safeParse({
    name: f.get("name"), description: f.get("description") ?? "", categoryId: f.get("categoryId"),
    unitLabel: f.get("unitLabel") ?? "", displayOrder: str(f, "displayOrder") || "0",
  });
  const errs: Record<string, string> = {};
  if (!p.success) for (const i of p.error.issues) errs[String(i.path[0])] ??= i.message;
  const price = parseRupeesToPaise(str(f, "price"));
  if (price == null) errs.price = "Enter a valid price, e.g. 125 or 125.50";
  const origRaw = str(f, "originalPrice");
  const orig = origRaw ? parseRupeesToPaise(origRaw) : null;
  if (origRaw && orig == null) errs.originalPrice = "Enter a valid price";
  else if (orig != null && price != null && orig <= price) errs.originalPrice = "Original price must be higher than the selling price (or leave blank)";
  const stockRaw = str(f, "stock");
  let stock: number | null = null;
  if (stockRaw) { if (!/^\d{1,7}$/.test(stockRaw)) errs.stock = "Enter a whole number or leave blank"; else stock = Number(stockRaw); }
  const img = safeImageUrl(str(f, "imageUrl"));
  if (img === undefined) errs.imageUrl = "Enter a valid http(s) image link";
  if (Object.keys(errs).length || !p.success) return { errs };
  return {
    input: {
      name: p.data.name, description: p.data.description || null, categoryId: p.data.categoryId, imageUrl: img ?? null,
      unitLabel: p.data.unitLabel, pricePaise: price!, originalPricePaise: orig, stockQuantity: stock,
      isAvailable: flag(f, "isAvailable"), isActive: flag(f, "isActive"), displayOrder: p.data.displayOrder,
    },
  };
}

export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    await requireAdminAction("catalog:write");
    const { input, errs } = parseProduct(f);
    if (!input) return fail("Please fix the highlighted fields.", errs);
    if (!(await catalog.getCategory(input.categoryId))) return fail("Please fix the highlighted fields.", { categoryId: "That category no longer exists" });
    const id = Number(f.get("id") || 0);
    if (id) {
      if (!(await catalog.updateProduct(id, input))) return fail("This product no longer exists.");
    } else {
      await catalog.createProduct(input);
    }
    revalidatePath("/"); revalidatePath("/admin/products");
    redirect("/admin/products?saved=1");
  });
}

export async function deleteProductAction(id: number) {
  await requireAdminAction("catalog:write");
  await catalog.deleteProduct(id);
  revalidatePath("/"); revalidatePath("/admin/products");
}

export async function toggleProductAction(id: number, field: "isActive" | "isAvailable", value: boolean) {
  await requireAdminAction("catalog:write");
  await catalog.setProductFlags(id, { [field]: value });
  revalidatePath("/"); revalidatePath("/admin/products");
}

// ───────────── categories ─────────────
export async function saveCategoryAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    await requireAdminAction("catalog:write");
    const name = str(f, "name");
    const errs: Record<string, string> = {};
    if (name.length < 2 || name.length > 60) errs.name = "Enter a name (2–60 characters)";
    const order = str(f, "displayOrder") || "0";
    if (!/^\d{1,6}$/.test(order)) errs.displayOrder = "Enter a whole number";
    const img = safeImageUrl(str(f, "imageUrl"));
    if (img === undefined) errs.imageUrl = "Enter a valid http(s) image link";
    if (Object.keys(errs).length) return fail("Please fix the highlighted fields.", errs);
    const input = { name, description: str(f, "description").slice(0, 300) || null, imageUrl: img ?? null, displayOrder: Number(order), isActive: flag(f, "isActive") };
    const id = Number(f.get("id") || 0);
    if (id) { if (!(await catalog.updateCategory(id, input))) return fail("This category no longer exists."); }
    else await catalog.createCategory(input);
    revalidatePath("/"); revalidatePath("/admin/categories");
    return { ok: id ? "Category updated." : "Category added." };
  });
}

export async function toggleCategoryAction(id: number, active: boolean) {
  await requireAdminAction("catalog:write");
  await catalog.setCategoryActive(id, active);
  revalidatePath("/"); revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(id: number, reassignTo: number | null): Promise<{ error?: string }> {
  try {
    await requireAdminAction("catalog:write");
    const r = await catalog.deleteCategory(id, reassignTo);
    revalidatePath("/"); revalidatePath("/admin/categories");
    if (r.ok) return {};
    return { error: r.reason === "has_products" ? `This category still has ${r.count} product(s). Choose another category to move them to, then delete.` : "Category not found." };
  } catch (e) {
    return { error: e instanceof ForbiddenError ? e.message : "Could not delete. Please try again." };
  }
}

// ───────────── settings ─────────────
export async function saveSettingsAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    const admin = await requireAdminAction("settings:write");
    const errs: Record<string, string> = {};
    const storeName = str(f, "storeName");
    if (storeName.length < 2 || storeName.length > 80) errs.storeName = "Enter the shop name";
    const waRaw = str(f, "whatsappNumber");
    const wa = waRaw ? normalizeWhatsappNumber(waRaw) : null;
    if (waRaw && !wa) errs.whatsappNumber = "Enter digits with country code, e.g. 919876543210";
    const money = (k: string) => {
      const raw = str(f, k);
      if (!raw) return null;
      const v = parseRupeesToPaise(raw);
      if (v == null) errs[k] = "Enter a valid amount or leave blank";
      return v;
    };
    const delivery = money("deliveryCharge");
    const minimum = money("minimumOrder");
    const symbol = str(f, "currencySymbol") || "₹";
    if (symbol.length > 4) errs.currencySymbol = "Max 4 characters";
    if (Object.keys(errs).length) return fail("Please fix the highlighted fields.", errs);
    await settingsRepo.updateSettings({
      storeName, whatsappNumber: wa, contactPhone: str(f, "contactPhone").slice(0, 30) || null, address: str(f, "address").slice(0, 300) || null,
      deliveryArea: str(f, "deliveryArea").slice(0, 200) || null, deliveryInstructions: str(f, "deliveryInstructions").slice(0, 500) || null,
      deliveryChargePaise: delivery || null, minimumOrderPaise: minimum || null, currencySymbol: symbol,
    }, admin.id);
    revalidatePath("/"); revalidatePath("/checkout"); revalidatePath("/admin/settings");
    return { ok: "Settings saved." };
  });
}

// ───────────── profile ─────────────
export async function updateProfileAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    const me = await requireAdminAction();
    const name = str(f, "name");
    const email = str(f, "email").toLowerCase();
    const current = String(f.get("currentPassword") ?? "");
    if (name.length < 2 || name.length > 80) return fail("Enter your name.", { name: "Enter your name" });
    if (!z.string().email().safeParse(email).success) return fail("Enter a valid email.", { email: "Enter a valid email" });
    if (email !== me.email.toLowerCase()) {
      if (!(await rateLimit(`pw:${me.id}`, 8, 900))) return fail("Too many attempts. Try again later.");
      const row = (await db().execute({ sql: "SELECT password_hash FROM admins WHERE id = ?", args: [me.id] })).rows[0];
      if (!current || !(await verifyPassword(current, String(row.password_hash)))) return fail("Enter your current password to change your email.", { currentPassword: "Incorrect password" });
    }
    try {
      await db().execute({ sql: "UPDATE admins SET name=?, email=?, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?", args: [name, email, me.id] });
    } catch (e) {
      if (String(e).includes("UNIQUE")) return fail("That email is already used by another admin.", { email: "Already in use" });
      throw e;
    }
    revalidatePath("/admin", "layout");
    return { ok: "Profile updated." };
  });
}

export async function changePasswordAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    const me = await requireAdminAction();
    if (!(await rateLimit(`pw:${me.id}`, 8, 900))) return fail("Too many attempts. Try again later.");
    const current = String(f.get("currentPassword") ?? "");
    const next = String(f.get("newPassword") ?? "");
    const confirm = String(f.get("confirmPassword") ?? "");
    const row = (await db().execute({ sql: "SELECT password_hash FROM admins WHERE id = ?", args: [me.id] })).rows[0];
    if (!(await verifyPassword(current, String(row.password_hash)))) return fail("Your current password is incorrect.", { currentPassword: "Incorrect password" });
    const problem = passwordProblem(next);
    if (problem) return fail(problem, { newPassword: problem });
    if (next !== confirm) return fail("The new passwords don't match.", { confirmPassword: "Doesn't match" });
    await setAdminPassword(me.id, await hashPassword(next));
    const v = (await db().execute({ sql: "SELECT session_version FROM admins WHERE id = ?", args: [me.id] })).rows[0];
    await createSession(me.id, Number(v.session_version)); // keep this device signed in; all other sessions end
    return { ok: "Password changed. Other devices have been signed out." };
  });
}

// ───────────── admin users (super admin only) ─────────────
export async function createAdminAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    await requireAdminAction("admins:manage");
    const name = str(f, "name"), email = str(f, "email").toLowerCase(), password = String(f.get("password") ?? "");
    const role = f.get("role") === "super_admin" ? "super_admin" : "admin";
    const errs: Record<string, string> = {};
    if (name.length < 2) errs.name = "Enter a name";
    if (!z.string().email().safeParse(email).success) errs.email = "Enter a valid email";
    const pp = passwordProblem(password);
    if (pp) errs.password = pp;
    if (Object.keys(errs).length) return fail("Please fix the highlighted fields.", errs);
    const r = await createAdmin({ name, email, passwordHash: await hashPassword(password), role, canEditSettings: flag(f, "canEditSettings") });
    if (r === "email_taken") return fail("An admin with that email already exists.", { email: "Already in use" });
    revalidatePath("/admin/admins");
    return { ok: `Admin ${email} created. Share the password with them securely.` };
  });
}

export async function updateAdminAction(id: number, change: { role?: "super_admin" | "admin"; isActive?: boolean; canEditSettings?: boolean }): Promise<{ error?: string }> {
  try {
    await requireAdminAction("admins:manage");
    const r = await updateAdminAccess(id, change);
    revalidatePath("/admin/admins");
    if (r === "last_super_admin") return { error: "There must always be at least one active Super Admin." };
    if (r === "not_found") return { error: "Admin not found." };
    return {};
  } catch (e) {
    return { error: e instanceof ForbiddenError ? e.message : "Could not update. Please try again." };
  }
}

export async function resetAdminPasswordAction(_: FormState, f: FormData): Promise<FormState> {
  return guarded(async () => {
    await requireAdminAction("admins:manage");
    const id = Number(f.get("id"));
    const pw = String(f.get("password") ?? "");
    const pp = passwordProblem(pw);
    if (pp) return fail(pp, { password: pp });
    await setAdminPassword(id, await hashPassword(pw));
    revalidatePath("/admin/admins");
    return { ok: "Password reset. That admin is signed out everywhere and must use the new password." };
  });
}

// ───────────── orders ─────────────
export async function updateOrderStatusAction(id: number, status: string): Promise<{ error?: string }> {
  try {
    await requireAdminAction("orders:manage");
    if (!(ORDER_STATUSES as readonly string[]).includes(status)) return { error: "Invalid status." };
    const r = await updateOrderStatus(id, status as OrderStatus);
    revalidatePath("/admin/orders"); revalidatePath(`/admin/orders/${id}`); revalidatePath("/admin");
    if (r === "locked") return { error: "A cancelled order can't be reopened." };
    if (r === "not_found") return { error: "Order not found." };
    return {};
  } catch (e) {
    return { error: e instanceof ForbiddenError ? e.message : "Could not update. Please try again." };
  }
}
