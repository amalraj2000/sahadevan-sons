"use client";
import Link from "next/link";
import { ActionButton, ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteProductAction, toggleProductAction } from "../../actions";

export function ProductRowActions({ id, name, isActive, isAvailable }: { id: number; name: string; isActive: boolean; isAvailable: boolean }) {
  const cls = "btn btn-outline btn-sm";
  return (
    <span className="flex flex-wrap gap-1">
      <ActionButton className={cls} action={() => toggleProductAction(id, "isAvailable", !isAvailable)}>{isAvailable ? "Mark out of stock" : "Mark in stock"}</ActionButton>
      <ActionButton className={cls} action={() => toggleProductAction(id, "isActive", !isActive)}>{isActive ? "Deactivate" : "Activate"}</ActionButton>
      <Link href={`/admin/products/${id}/edit`} className={cls}>Edit</Link>
      <ConfirmButton className="btn btn-danger btn-sm" message={`Delete “${name}” permanently? This cannot be undone.`} action={() => deleteProductAction(id)}>Delete</ConfirmButton>
    </span>
  );
}
