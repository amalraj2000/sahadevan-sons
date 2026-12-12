import { z } from "zod";

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  phone: z
    .string()
    .trim()
    .transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, ""))
    .refine((s) => /^[6-9]\d{9}$/.test(s), "Enter a valid 10-digit mobile number"),
  house: z.string().trim().min(1, "Enter house name or number").max(120),
  street: z.string().trim().min(2, "Enter street or locality").max(160),
  landmark: z.string().trim().max(120).optional().default(""),
  instructions: z.string().trim().max(300).optional().default(""),
});
export type Customer = z.infer<typeof customerSchema>;

export const orderInputSchema = z.object({
  customer: customerSchema,
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(99), expectedPricePaise: z.number().int().min(0) })).min(1, "Your cart is empty").max(100),
});
export type OrderInput = z.input<typeof orderInputSchema>;

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.filter((p) => p !== "customer").join(".") || "_";
    out[k] ??= i.message;
  }
  return out;
}
