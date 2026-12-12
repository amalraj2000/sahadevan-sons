"use client";
import { useTransition } from "react";
import { ConfirmDeleteIcon } from "@/components/admin/ConfirmButton";
import { IconLink } from "@/components/admin/Icons";
import { deleteProductAction, toggleProductAction } from "../../actions";

/** Status pills double as toggles: click "Active" to deactivate, "In stock" to mark out of stock. */
export function ProductStatusToggles({ id, name, isActive, inStock, isAvailable }: { id: number; name: string; isActive: boolean; inStock: boolean; isAvailable: boolean }) {
  const [pending, start] = useTransition();
  const pill = (on: boolean) => `pill cursor-pointer ${on ? "pill-ok" : "pill-bad"} disabled:opacity-50`;
  return (
    <span className="flex flex-wrap gap-1">
      <button type="button" disabled={pending} className={`${pill(isActive)} ${isActive ? "" : "!bg-gray-100 !text-muted"}`} title={isActive ? `Deactivate ${name}` : `Activate ${name}`} aria-label={isActive ? `Active — click to deactivate ${name}` : `Inactive — click to activate ${name}`}
        onClick={() => start(async () => { await toggleProductAction(id, "isActive", !isActive); })}>{isActive ? "Active" : "Inactive"}</button>
      <button type="button" disabled={pending} className={pill(inStock)} title={isAvailable ? `Mark ${name} out of stock` : `Mark ${name} in stock`} aria-label={inStock ? `In stock — click to mark ${name} out of stock` : `Out of stock — click to mark ${name} in stock`}
        onClick={() => start(async () => { await toggleProductAction(id, "isAvailable", !isAvailable); })}>{inStock ? "In stock" : "Out of stock"}</button>
    </span>
  );
}

export function ProductRowActions({ id, name, isActive }: { id: number; name: string; isActive: boolean }) {
  return (
    <span className="flex items-center justify-end gap-1">
      {isActive && <IconLink kind="view" href={`/product/${id}`} label={`View ${name} in shop`} external />}
      <IconLink kind="edit" href={`/admin/products/${id}/edit`} label={`Edit ${name}`} />
      <ConfirmDeleteIcon label={`Delete ${name}`} message={`Delete “${name}” permanently? This cannot be undone.`} action={() => deleteProductAction(id)} />
    </span>
  );
}
