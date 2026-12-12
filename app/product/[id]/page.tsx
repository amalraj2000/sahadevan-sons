import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, settingsRepo } from "@/lib/products";
import { getCustomer } from "@/lib/auth/customer";
import { AddControl } from "@/components/AddControl";
import { CartBar } from "@/components/CartBar";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { StoreFooter } from "@/components/StoreFooter";
import { ShopHeader } from "@/components/ShopHeader";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid) || pid <= 0) notFound();
  const [p, settings, me, all] = await Promise.all([catalog.getPublicProduct(pid), settingsRepo.getSettings(), getCustomer(), catalog.listPublicProducts()]);
  if (!p) notFound();
  const sym = settings.currencySymbol;
  const discount = p.originalPricePaise ? Math.round(((p.originalPricePaise - p.pricePaise) / p.originalPricePaise) * 100) : 0;
  const related = all.filter((x) => x.categoryId === p.categoryId && x.id !== p.id).slice(0, 10);
  return (
    <div className="flex min-h-dvh flex-col">
      <ShopHeader storeName={settings.storeName} area={settings.deliveryArea} phone={settings.contactPhone} customer={me ? { name: me.name, phone: me.phone } : null} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-3">
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted"><Link href="/" className="font-semibold text-brand">Home</Link> / {p.categoryName}</nav>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card overflow-hidden"><ProductImage src={p.imageUrl} alt={p.name} className="aspect-square w-full" /></div>
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-extrabold leading-tight">{p.name}</h1>
              <p className="text-sm text-muted">{p.unitLabel}</p>
            </div>
            <p className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold">{formatPaise(p.pricePaise, sym)}</span>
              {p.originalPricePaise && <span className="text-sm text-muted line-through">{formatPaise(p.originalPricePaise, sym)}</span>}
              {discount > 0 && <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-bold text-white">{discount}% OFF</span>}
            </p>
            <div className="w-full md:max-w-xs"><AddControl p={p} big /></div>
            {p.maxQuantity != null && p.inStock && p.maxQuantity <= 5 && <p className="text-sm font-semibold text-brand-dark">Only {p.maxQuantity} left</p>}
            {p.description && <section><h2 className="mb-1 font-bold">About this product</h2><p className="whitespace-pre-line text-sm text-ink/80">{p.description}</p></section>}
            {p.isSample && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Sample product for testing.</p>}
          </div>
        </div>
        {related.length > 0 && (
          <section className="mt-6" aria-label="More from this category">
            <h2 className="mb-2 text-lg font-extrabold">More in {p.categoryName}</h2>
            <div className="no-scrollbar -mx-3 flex gap-3 overflow-x-auto px-3 pb-1">{related.map((r) => <ProductCard key={r.id} p={r} symbol={sym} className="w-40 shrink-0" />)}</div>
          </section>
        )}
      </main>
      <StoreFooter name={settings.storeName} address={settings.address} phone={settings.contactPhone} area={settings.deliveryArea} />
      <CartBar symbol={sym} />
    </div>
  );
}
