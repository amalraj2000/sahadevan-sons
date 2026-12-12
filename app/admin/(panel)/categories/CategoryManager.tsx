"use client";
import { useActionState, useState } from "react";
import { saveCategoryAction, toggleCategoryAction, deleteCategoryAction } from "../../actions";
import { Check, Field, Message, Submit } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/ImageField";
import { ActionButton } from "@/components/admin/ConfirmButton";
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

function DeleteCategory({ cat, others }: { cat: Category; others: Category[] }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<number | "">("");
  const [err, setErr] = useState<string | null>(null);
  const count = cat.productCount ?? 0;
  if (!open) return <button className="btn btn-danger min-h-9 px-3 text-xs" onClick={() => setOpen(true)}>Delete</button>;
  return (
    <div className="mt-2 w-full space-y-2 rounded-lg border border-[#f3b9bc] bg-brand-soft p-3 text-sm">
      <p className="font-semibold">Delete “{cat.name}”?</p>
      {count > 0 ? (
        <>
          <p>{count} product(s) are in this category. Move them to:</p>
          <select className="input" value={target} onChange={(e) => setTarget(Number(e.target.value) || "")} aria-label="Move products to">
            <option value="">Choose a category…</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </>
      ) : <p>This cannot be undone.</p>}
      {err && <p role="alert" className="font-medium text-brand-dark">{err}</p>}
      <div className="flex gap-2">
        <ActionButton className="btn btn-primary min-h-9 px-3 text-xs" action={async () => {
          if (count > 0 && !target) { setErr("Choose where to move the products first."); return; }
          const r = await deleteCategoryAction(cat.id, target || null);
          if (r.error) setErr(r.error);
        }}>Yes, delete</ActionButton>
        <button className="btn btn-outline min-h-9 px-3 text-xs" onClick={() => { setOpen(false); setErr(null); }}>Cancel</button>
      </div>
    </div>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Categories</h1>
      <details className="card p-4" open={categories.length === 0}>
        <summary className="cursor-pointer font-bold">+ Add category</summary>
        <div className="mt-3"><CategoryForm /></div>
      </details>
      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c.id} className="card p-3">
            {editing === c.id ? <CategoryForm cat={c} onDone={() => setEditing(null)} /> : (
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.name} <span className="text-xs font-normal text-muted">#{c.displayOrder} · {c.productCount} product(s)</span></p>
                  {c.description && <p className="truncate text-xs text-muted">{c.description}</p>}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.isActive ? "bg-green-50 text-ok" : "bg-gray-100 text-muted"}`}>{c.isActive ? "Active" : "Inactive"}</span>
                <ActionButton className="btn btn-outline min-h-9 px-3 text-xs" action={() => toggleCategoryAction(c.id, !c.isActive)}>{c.isActive ? "Deactivate" : "Activate"}</ActionButton>
                <button className="btn btn-outline min-h-9 px-3 text-xs" onClick={() => setEditing(c.id)}>Edit</button>
                <DeleteCategory cat={c} others={categories.filter((o) => o.id !== c.id)} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
