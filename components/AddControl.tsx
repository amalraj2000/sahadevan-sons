"use client";
import { useCart } from "./CartProvider";
import type { PublicProduct } from "@/lib/products/types";

export function Stepper({ qty, max, onChange, name, big }: { qty: number; max: number | null; onChange: (q: number) => void; name: string; big?: boolean }) {
  const h = big ? "h-12" : "h-10";
  return (
    <div className={`flex ${h} items-center justify-between rounded-xl bg-brand text-white`} role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" className={`${h} w-11 text-2xl font-bold`} aria-label={`Decrease ${name}`} onClick={() => onChange(qty - 1)}>−</button>
      <span className="min-w-6 text-center font-bold" aria-live="polite">{qty}</span>
      <button type="button" className={`${h} w-11 text-2xl font-bold disabled:opacity-40`} aria-label={`Increase ${name}`} disabled={max != null && qty >= max} onClick={() => onChange(qty + 1)}>+</button>
    </div>
  );
}

export function AddControl({ p, big }: { p: PublicProduct; big?: boolean }) {
  const { lines, dispatch } = useCart();
  const qty = lines.find((l) => l.productId === p.id)?.quantity ?? 0;
  if (!p.inStock) return <button className={`btn btn-outline w-full ${big ? "h-12" : "h-10 min-h-10"}`} disabled>Out of stock</button>;
  if (qty === 0) {
    return (
      <button
        className={`w-full rounded-xl border-2 border-brand bg-white font-extrabold text-brand ${big ? "h-12 text-base" : "h-10 text-sm"}`}
        onClick={() => dispatch({ type: "add", line: { productId: p.id, name: p.name, unitLabel: p.unitLabel, unitPricePaise: p.pricePaise, imageUrl: p.imageUrl } })}
      >ADD</button>
    );
  }
  return <Stepper qty={qty} max={p.maxQuantity} name={p.name} big={big} onChange={(q) => dispatch({ type: "set", productId: p.id, quantity: q })} />;
}
