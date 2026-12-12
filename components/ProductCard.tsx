import Link from "next/link";
import { AddControl } from "./AddControl";
import { ProductImage } from "./ProductImage";
import { formatPaise } from "@/lib/money";
import type { PublicProduct } from "@/lib/products/types";

export function ProductCard({ p, symbol, className = "" }: { p: PublicProduct; symbol: string; className?: string }) {
  const discount = p.originalPricePaise ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100) : 0;
  return (
    <article className={`card flex flex-col overflow-hidden ${className}`}>
      <Link href={`/product/${p.id}`} className="block" aria-label={`${p.name} details`}>
        <div className="relative">
          <ProductImage src={p.imageUrl} alt={p.name} className={`aspect-square w-full ${p.inStock ? "" : "opacity-50"}`} />
          {discount > 0 && p.inStock && <span className="absolute left-0 top-2 rounded-r-md bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">{discount}% OFF</span>}
          {p.isSample && <span className="absolute right-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">SAMPLE</span>}
        </div>
        <div className="px-3 pt-2">
          <p className="text-xs text-muted">{p.unitLabel || " "}</p>
          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5">{p.name}</h3>
        </div>
      </Link>
      <div className="mt-auto flex items-end justify-between gap-2 px-3 pb-3 pt-1">
        <p className="leading-tight">
          <span className="block text-base font-extrabold">{formatPaise(p.pricePaise, symbol)}</span>
          {p.originalPricePaise && <span className="text-xs text-muted line-through">{formatPaise(p.originalPricePaise, symbol)}</span>}
        </p>
        <div className="w-24 shrink-0"><AddControl p={p} /></div>
      </div>
    </article>
  );
}
