"use client";
import { useMemo, useState } from "react";
import { CartBar } from "./CartBar";
import { HeroBanner } from "./HeroBanner";
import { ProductCard } from "./ProductCard";
import { StoreFooter } from "./StoreFooter";
import { ShopHeader, type ShopCustomer } from "./ShopHeader";
import type { PublicCategory, PublicProduct } from "@/lib/products/types";

type Store = { name: string; area: string | null; phone: string | null; address: string | null; symbol: string };

function CategoryTile({ c, active, onClick }: { c: PublicCategory; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active} className="flex w-20 shrink-0 flex-col items-center gap-1 sm:w-24">
      <span className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border-2 sm:h-20 sm:w-20 ${active ? "border-brand bg-brand-soft" : "border-transparent bg-brand-soft"}`}>
        {c.imageUrl /* eslint-disable-next-line @next/next/no-img-element */ ? <img src={c.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="text-2xl font-extrabold text-brand">{c.name.charAt(0)}</span>}
      </span>
      <span className={`line-clamp-2 text-center text-xs leading-tight ${active ? "font-bold text-brand-dark" : "font-medium"}`}>{c.name}</span>
    </button>
  );
}

export function Storefront({ categories, products, store, customer }: { categories: PublicCategory[]; products: PublicProduct[]; store: Store; customer: ShopCustomer }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<number | null>(null);
  const filtering = q.trim() !== "" || cat !== null;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => (cat == null || p.categoryId === cat) && (!needle || p.name.toLowerCase().includes(needle)));
  }, [products, q, cat]);

  const rails = useMemo(
    () => categories.map((c) => ({ c, items: products.filter((p) => p.categoryId === c.id) })).filter((r) => r.items.length > 0),
    [categories, products],
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <ShopHeader storeName={store.name} area={store.area} phone={store.phone} customer={customer}>
        <div className="relative mt-2">
          <input type="search" inputMode="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search "rice", "milk"…' aria-label="Search products" className="input rounded-2xl bg-surface pr-10" />
          {q && <button className="absolute right-1 top-1 h-9 w-9 text-xl text-muted" aria-label="Clear search" onClick={() => setQ("")}>×</button>}
        </div>
      </ShopHeader>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3">
        {!filtering && <HeroBanner storeName={store.name} area={store.area} />}
        <div id="shop" className="scroll-mt-32" />
        {products.some((p) => p.isSample) && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Showing sample products and prices for testing. Real products are added from the admin dashboard.</p>}

        {categories.length > 0 && (
          <nav aria-label="Categories" className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap sm:overflow-visible">
            {categories.map((c) => <CategoryTile key={c.id} c={c} active={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)} />)}
          </nav>
        )}

        {filtering ? (
          <section className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{cat != null ? categories.find((c) => c.id === cat)?.name : "Search results"} <span className="text-sm font-normal text-muted">({shown.length})</span></h2>
              <button className="text-sm font-semibold text-brand" onClick={() => { setQ(""); setCat(null); }}>Clear</button>
            </div>
            {shown.length === 0 ? (
              <div className="card p-8 text-center"><p className="font-semibold">No products match your search</p><p className="mt-1 text-sm text-muted">Try a different word or category.</p></div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{shown.map((p) => <ProductCard key={p.id} p={p} symbol={store.symbol} />)}</div>
            )}
          </section>
        ) : rails.length === 0 ? (
          <div className="card mt-6 p-8 text-center"><p className="font-semibold">No products yet</p><p className="mt-1 text-sm text-muted">Please check back soon.</p></div>
        ) : (
          rails.map(({ c, items }) => (
            <section key={c.id} className="mt-5" aria-label={c.name}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-lg font-extrabold">{c.name}</h2>
                <button className="text-sm font-semibold text-brand" onClick={() => setCat(c.id)}>See all</button>
              </div>
              <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1">
                {items.slice(0, 12).map((p) => <ProductCard key={p.id} p={p} symbol={store.symbol} className="w-40 shrink-0 sm:w-44" />)}
              </div>
            </section>
          ))
        )}
      </main>
      <StoreFooter name={store.name} address={store.address} phone={store.phone} area={store.area} />
      <CartBar symbol={store.symbol} />
    </div>
  );
}
