import { requireAdminPage } from "@/lib/auth/session";
import Link from "next/link";
import { catalog } from "@/lib/products";
import { formatPaise } from "@/lib/money";
import { ProductRowActions } from "./RowActions";
import type { ProductFilter } from "@/lib/products/types";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; saved?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const filter: ProductFilter = {
    q: sp.q?.trim() || undefined,
    categoryId: Number(sp.category) || undefined,
    status: (["active", "inactive", "out"].includes(sp.status ?? "") ? sp.status : "all") as ProductFilter["status"],
  };
  const [products, categories] = await Promise.all([catalog.listProducts(filter), catalog.listCategories()]);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h1 className="text-xl font-bold">Products</h1><Link href="/admin/products/new" className="btn btn-primary">+ Add</Link></div>
      {sp.saved && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm font-medium text-ok">Product saved.</p>}
      <form className="card grid gap-2 p-3 sm:grid-cols-4" action="/admin/products">
        <input name="q" defaultValue={sp.q} placeholder="Search name" aria-label="Search products" className="input sm:col-span-2" />
        <select name="category" defaultValue={sp.category ?? ""} className="input" aria-label="Category"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="status" defaultValue={sp.status ?? "all"} className="input" aria-label="Status"><option value="all">All</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="out">Out of stock</option></select>
        <button className="btn btn-outline sm:col-span-4">Filter</button>
      </form>
      {products.length === 0 ? <p className="card p-6 text-center text-sm text-muted">No products found.</p> : (
        <ul className="space-y-2">
          {products.map((p) => (
            <li key={p.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/admin/products/${p.id}/edit`} className="block truncate font-semibold hover:underline">{p.name} <span className="font-normal text-muted">{p.unitLabel}</span></Link>
                  <p className="text-xs text-muted">{p.categoryName}{p.stockQuantity != null && ` · stock ${p.stockQuantity}`}{p.isSample && " · SAMPLE"}</p>
                  <p className="text-xs text-muted">Created {new Date(p.createdAt).toLocaleDateString("en-IN")} · Updated {new Date(p.updatedAt).toLocaleString("en-IN")}</p>
                </div>
                <p className="shrink-0 font-bold">{formatPaise(p.pricePaise)}</p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full px-2 py-0.5 font-semibold ${p.isActive ? "bg-green-50 text-ok" : "bg-gray-100 text-muted"}`}>{p.isActive ? "Active" : "Inactive"}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${p.isAvailable && p.stockQuantity !== 0 ? "bg-green-50 text-ok" : "bg-brand-soft text-brand-dark"}`}>{p.isAvailable && p.stockQuantity !== 0 ? "In stock" : "Out of stock"}</span>
                <ProductRowActions id={p.id} name={p.name} isActive={p.isActive} isAvailable={p.isAvailable} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
