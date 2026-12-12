import { z } from "zod";

export function normalizePhone(s: string): string {
  return s.trim().replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
}

export const phoneSchema = z.string().transform(normalizePhone).refine((s) => /^[6-9]\d{9}$/.test(s), "Enter a valid 10-digit mobile number");

export const addressSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  house: z.string().trim().min(1, "Enter house name or number").max(120),
  street: z.string().trim().min(2, "Enter street or locality").max(160),
  landmark: z.string().trim().max(120).optional().default(""),
});

export const cartItemsSchema = z
  .array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(99), expectedPricePaise: z.number().int().min(0) }))
  .min(1, "Your cart is empty")
  .max(100);

export const placeOrderSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  items: cartItemsSchema,
  addressId: z.number().int().positive().optional(),
  address: addressSchema.optional(),
  instructions: z.string().trim().max(300).optional().default(""),
});
export type PlaceOrderInput = z.input<typeof placeOrderSchema>;

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.filter((p) => p !== "address").join(".") || "_";
    out[k] ??= i.message;
  }
  return out;
}
