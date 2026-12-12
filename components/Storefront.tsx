"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "./CartProvider";
import { Logo } from "./Logo";
import { ProductImage } from "./ProductImage";
import { formatPaise } from "@/lib/money";
import type { PublicCategory, PublicProduct } from "@/lib/products/types";

type Store = { name: string; area: string | null; phone: string | null; symbol: string };

function CartIcon({ count }: { count: number }) {
  return (
    <Link href="/checkout" aria-label={`Cart, ${count} items`} className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 11h11l2-8H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /></svg>
      {count > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-brand px-1 text-center text-xs font-bold leading-5 text-white">{count}</span>}
    </Link>
  );
}

function Stepper({ qty, max, onChange, name }: { qty: number; max: number | null; onChange: (q: number) => void; name: string }) {
  return (
    <div className="flex h-11 items-center justify-between rounded-xl border border-brand bg-white" role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" className="h-11 w-11 text-2xl font-bold text-brand" aria-label={`Decrease ${name}`} onClick={() => onChange(qty - 1)}>−</button>
      <span className="min-w-6 text-center font-bold" aria-live="polite">{qty}</span>
      <button type="button" className="h-11 w-11 text-2xl font-bold text-brand disabled:opacity-30" aria-label={`Increase ${name}`} disabled={max != null && qty >= max} onClick={() => onChange(qty + 1)}>+</button>
    </div>
  );
}

function ProductCard({ p, symbol }: { p: PublicProduct; symbol: string }) {
  const { lines, dispatch } = useCart();
  const qty = lines.find((l) => l.productId === p.id)?.quantity ?? 0;
  const discount = p.originalPricePaise ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100) : 0;
  return (
    <article className={`card flex flex-col overflow-hidden ${p.inStock ? "" : "opacity-80"}`}>
      <div className="relative">
        <ProductImage src={p.imageUrl} alt={p.name} className="aspect-square w-full" />
        {discount > 0 && p.inStock && <span className="absolute left-2 top-2 rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-white">{discount}% OFF</span>}
        {p.isSample && <span className="absolute right-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">SAMPLE</span>}
        {!p.inStock && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-xs font-semibold text-white">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5">{p.name}</h3>
        <p className="text-xs text-muted">{p.unitLabel || " "}</p>
        <p className="flex items-baseline gap-2">
          <span className="text-base font-bold">{formatPaise(p.pricePaise, symbol)}</span>
          {p.originalPricePaise && <span className="text-xs text-muted line-through">{formatPaise(p.originalPricePaise, symbol)}</span>}
        </p>
        <div className="mt-auto pt-2">
          {!p.inStock ? (
            <button className="btn btn-outline w-full" disabled>Unavailable</button>
          ) : qty === 0 ? (
            <button className="btn btn-primary w-full" onClick={() => dispatch({ type: "add", line: { productId: p.id, name: p.name, unitLabel: p.unitLabel, unitPricePaise: p.pricePaise, imageUrl: p.imageUrl } })}>Add</button>
          ) : (
            <Stepper qty={qty} max={p.maxQuantity} name={p.name} onChange={(q) => dispatch({ type: "set", productId: p.id, quantity: q })} />
          )}
        </div>
      </div>
    </article>
  );
}

export function Storefront({ categories, products, store }: { categories: PublicCategory[]; products: PublicProduct[]; store: Store }) {
  const { count, subtotalPaise } = useCart();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | null>(null);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => (cat == null || p.categoryId === cat) && (!needle || p.name.toLowerCase().includes(needle)));
  }, [products, q, cat]);

  const hasSample = products.some((p) => p.isSample);

  return (
    <div className={count > 0 ? "pb-28" : "pb-8"}>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-3 pt-2">
          <div className="flex items-center gap-2">
            <Logo />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-extrabold leading-tight text-brand-dark">{store.name}</h1>
              {store.area && <p className="truncate text-xs text-muted">Delivers: {store.area}</p>}
            </div>
            <CartIcon count={count} />
          </div>
          <div className="relative mt-2">
            <input
              type="search" inputMode="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search products" aria-label="Search products" className="input pr-10"
            />
            {q && <button className="absolute right-1 top-1 h-9 w-9 text-xl text-muted" aria-label="Clear search" onClick={() => setQ("")}>×</button>}
          </div>
          <nav aria-label="Categories" className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 py-2 sm:flex-wrap">
            {[{ id: null as number | null, name: "All" }, ...categories].map((c) => (
              <button
                key={c.id ?? "all"} onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${cat === c.id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}
              >{c.name}</button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3">
        <section className="py-3">
          <h2 className="text-lg font-bold">Your Everyday Essentials, Delivered Home.</h2>
          <p className="text-sm text-muted">Shop your daily groceries and household essentials from {store.name}.</p>
          {hasSample && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Showing sample products and prices for testing. Real products are added from the admin dashboard.</p>}
        </section>

        {shown.length === 0 ? (
          <div className="card mt-4 p-8 text-center">
            <p className="font-semibold">{products.length === 0 ? "No products yet" : "No products match your search"}</p>
            <p className="mt-1 text-sm text-muted">{products.length === 0 ? "Please check back soon." : "Try a different word or category."}</p>
            {(q || cat != null) && <button className="btn btn-outline mt-4" onClick={() => { setQ(""); setCat(null); }}>Clear search & filters</button>}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {shown.map((p) => <ProductCard key={p.id} p={p} symbol={store.symbol} />)}
          </div>
        )}
      </main>

      {count > 0 && (
        <Link href="/checkout" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-xl items-center justify-between rounded-2xl bg-brand px-4 py-3 text-white shadow-lg" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
          <span className="font-semibold">{count} item{count > 1 ? "s" : ""} · {formatPaise(subtotalPaise, store.symbol)}</span>
          <span className="font-bold">View cart →</span>
        </Link>
      )}
    </div>
  );
}
