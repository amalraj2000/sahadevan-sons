"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveProductAction } from "../../actions";
import { Check, Field, Message, Submit } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/ImageField";
import { paiseToInput } from "@/lib/money";
import type { Category, Product } from "@/lib/products/types";

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action] = useActionState(saveProductAction, null);
  const e = (k: string) => state?.fieldErrors?.[k];
  return (
    <form action={action} className="card space-y-3 p-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <Field name="name" label="Product name *" state={state}><input id="name" name="name" className="input" defaultValue={product?.name} required maxLength={120} aria-invalid={!!e("name")} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="categoryId" label="Category *" state={state}>
          <select id="categoryId" name="categoryId" className="input" defaultValue={product?.categoryId ?? ""} required aria-invalid={!!e("categoryId")}>
            <option value="" disabled>Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive ? "" : " (inactive)"}</option>)}
          </select>
        </Field>
        <Field name="unitLabel" label="Unit / pack size" state={state} hint="e.g. 1 kg, 500 g, 1 litre"><input id="unitLabel" name="unitLabel" className="input" defaultValue={product?.unitLabel} maxLength={40} /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field name="price" label="Selling price (₹) *" state={state}><input id="price" name="price" inputMode="decimal" className="input" defaultValue={paiseToInput(product?.pricePaise)} required aria-invalid={!!e("price")} /></Field>
        <Field name="originalPrice" label="Original price (₹)" state={state} hint="Optional, shows a discount"><input id="originalPrice" name="originalPrice" inputMode="decimal" className="input" defaultValue={paiseToInput(product?.originalPricePaise)} aria-invalid={!!e("originalPrice")} /></Field>
        <Field name="stock" label="Stock quantity" state={state} hint="Blank = don't track"><input id="stock" name="stock" inputMode="numeric" className="input" defaultValue={product?.stockQuantity ?? ""} aria-invalid={!!e("stock")} /></Field>
      </div>
      <Field name="imageUrl" label="Image" state={state}><ImageField defaultValue={product?.imageUrl ?? null} error={e("imageUrl")} /></Field>
      <Field name="description" label="Description" state={state}><textarea id="description" name="description" rows={3} className="input" defaultValue={product?.description ?? ""} maxLength={1000} /></Field>
      <Field name="displayOrder" label="Display order" state={state} hint="Lower numbers show first"><input id="displayOrder" name="displayOrder" inputMode="numeric" className="input sm:w-40" defaultValue={product?.displayOrder ?? 0} /></Field>
      <div className="flex flex-wrap gap-x-6">
        <Check name="isActive" label="Active (visible in shop)" defaultChecked={product?.isActive ?? true} />
        <Check name="isAvailable" label="In stock" defaultChecked={product?.isAvailable ?? true} />
      </div>
      {product && <p className="text-xs text-muted">Created {new Date(product.createdAt).toLocaleString("en-IN")} · Updated {new Date(product.updatedAt).toLocaleString("en-IN")}</p>}
      <Message state={state} />
      <div className="flex gap-2"><Submit>{product ? "Save changes" : "Add product"}</Submit><Link href="/admin/products" className="btn btn-outline">Cancel</Link></div>
    </form>
  );
}
