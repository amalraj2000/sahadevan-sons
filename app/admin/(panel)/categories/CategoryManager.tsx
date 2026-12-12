"use client";
import { Fragment, useActionState, useState } from "react";
import { saveCategoryAction, toggleCategoryAction, deleteCategoryAction } from "../../actions";
import { Check, Field, Message, Submit } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/ImageField";
import { ActionButton } from "@/components/admin/ConfirmButton";
import { IconButton, IconLink } from "@/components/admin/Icons";
import { ProductImage } from "@/components/ProductImage";
import type { Category } from "@/lib/products/types";

function CategoryForm({ cat, onDone }: { cat?: Category; onDone?: () => void }) {
  const [state, action] = useActionState(async (p: Parameters<typeof saveCategoryAction>[0], f: FormData) => {
    const r = await saveCategoryAction(p, f);
    if (r?.ok && cat) onDone?.();
    return r;
  }, null);
  return (
    <form action={action} className="space-y-3">
      {cat && <input type="hidden" name="id" value={cat.id} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2"><Field name="name" label="Name *" state={state}><input id="name" name="name" className="input" defaultValue={cat?.name} required maxLength={60} /></Field></div>
        <Field name="displayOrder" label="Order" state={state}><input id="displayOrder" name="displayOrder" inputMode="numeric" className="input" defaultValue={cat?.displayOrder ?? 0} /></Field>
      </div>
      <Field name="description" label="Description" state={state}><input id="description" name="description" className="input" defaultValue={cat?.description ?? ""} maxLength={300} /></Field>
      <Field name="imageUrl" label="Image (optional)" state={state}><ImageField defaultValue={cat?.imageUrl ?? null} error={state?.fieldErrors?.imageUrl} /></Field>
      <Check name="isActive" label="Active (visible in shop)" defaultChecked={cat?.isActive ?? true} />
      <Message state={state} />
      <div className="flex gap-2"><Submit>{cat ? "Save" : "Add category"}</Submit>{cat && <button type="button" className="btn btn-outline" onClick={onDone}>Cancel</button>}</div>
    </form>
  );
}

function DeletePanel({ cat, others, onClose }: { cat: Category; others: Category[]; onClose: () => void }) {
  const [target, setTarget] = useState<number | "">("");
  const [err, setErr] = useState<string | null>(null);
  const count = cat.productCount ?? 0;
  return (
    <div className="space-y-2 rounded-lg border border-[#f3b9bc] bg-brand-soft p-3 text-sm">
      <p className="font-semibold">Delete “{cat.name}”?</p>
      {count > 0 ? (
        <>
          <p>{count} product(s) are in this category. Move them to:</p>
          <select className="input max-w-sm" value={target} onChange={(e) => setTarget(Number(e.target.value) || "")} aria-label="Move products to">
            <option value="">Choose a category…</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      ) : <p>This cannot be undone.</p>}
      {err && <p role="alert" className="font-medium text-brand-dark">{err}</p>}
      <div className="flex gap-2">
        <ActionButton className="btn btn-primary btn-sm" action={async () => {
          if (count > 0 && !target) { setErr("Choose where to move the products first."); return; }
          const r = await deleteCategoryAction(cat.id, target || null);
          if (r.error) setErr(r.error);
        }}>Yes, delete</ActionButton>
        <button className="btn btn-outline btn-sm" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

export function CategoryManager({ categories, allCategories }: { categories: Category[]; allCategories: Category[] }) {
  const [panel, setPanel] = useState<{ id: number; mode: "edit" | "delete" } | null>(null);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Categories</h1>
      <details className="card p-4" open={categories.length === 0}>
        <summary className="cursor-pointer font-bold">+ Add category</summary>
        <div className="mt-3"><CategoryForm /></div>
      </details>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th></th><th className="num">Order</th><th>Name</th><th>Description</th><th className="num">Products</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {categories.length === 0 && <tr><td colSpan={7} className="text-center text-muted">No categories yet.</td></tr>}
          {categories.map((c) => (
            <Fragment key={c.id}>
              <tr>
                <td className="cell-img"><ProductImage src={c.imageUrl} alt="" className="h-10 w-10 rounded-lg" /></td><td className="num">{c.displayOrder}</td><td className="cell-title font-semibold">{c.name}</td><td className="max-w-64 truncate text-muted">{c.description}</td><td className="num">{c.productCount}</td>
                <td><ActionButton className={`pill cursor-pointer ${c.isActive ? "pill-ok" : "pill-off"}`} action={() => toggleCategoryAction(c.id, !c.isActive)}>{c.isActive ? "Active" : "Inactive"}</ActionButton></td>
                <td><div className="flex flex-wrap gap-1">
                  <IconLink kind="view" href={`/admin/products?category=${c.id}`} label={`View products in ${c.name}`} />
                  <IconButton kind="edit" label={`Edit ${c.name}`} onClick={() => setPanel({ id: c.id, mode: "edit" })} />
                  <IconButton kind="delete" label={`Delete ${c.name}`} onClick={() => setPanel({ id: c.id, mode: "delete" })} />
                </div></td>
              </tr>
              {panel?.id === c.id && (
                <tr><td colSpan={7} className="bg-surface">
                  {panel.mode === "edit" ? <CategoryForm cat={c} onDone={() => setPanel(null)} /> : <DeletePanel cat={c} others={allCategories.filter((o) => o.id !== c.id)} onClose={() => setPanel(null)} />}
                </td></tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
