import { requireAdminPage } from "@/lib/auth/session";
import Link from "next/link";
import { catalog } from "@/lib/products";
import { formatPaise } from "@/lib/money";
import { ProductRowActions, ProductStatusToggles } from "./RowActions";
import { ProductImage } from "@/components/ProductImage";
import { PAGE_SIZE, Pagination, parsePage } from "@/components/admin/Pagination";
import type { ProductFilter } from "@/lib/products/types";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; saved?: string; page?: string }> }) {
  await requireAdminPage();
  const sp = await searchParams;
  const filter: ProductFilter = {
    q: sp.q?.trim() || undefined,
    categoryId: Number(sp.category) || undefined,
    status: (["active", "inactive", "out"].includes(sp.status ?? "") ? sp.status : "all") as ProductFilter["status"],
  };
  const total = await catalog.countProducts(filter);
  const page = Math.min(parsePage(sp.page), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const [products, categories] = await Promise.all([catalog.listProducts({ ...filter, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }), catalog.listCategories()]);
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
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th></th><th>Product</th><th>Category</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
        <tbody>
          {products.length === 0 && <tr><td colSpan={8} className="text-center text-muted">No products found.</td></tr>}
          {products.map((p) => {
            const inStock = p.isAvailable && p.stockQuantity !== 0;
            return (
              <tr key={p.id}>
                <td className="cell-img"><ProductImage src={p.imageUrl} alt="" className="h-10 w-10 rounded-lg" /></td>
                <td className="cell-title"><Link href={`/admin/products/${p.id}/edit`} className="font-semibold hover:underline">{p.name}</Link><br /><span className="text-xs text-muted">{p.unitLabel}{p.isSample && " · SAMPLE"}</span></td>
                <td>{p.categoryName}</td>
                <td className="num font-semibold">{formatPaise(p.pricePaise)}</td>
                <td className="num">{p.stockQuantity ?? "—"}</td>
                <td><ProductStatusToggles id={p.id} name={p.name} isActive={p.isActive} inStock={inStock} isAvailable={p.isAvailable} /></td>
                <td className="text-xs text-muted">{new Date(p.updatedAt).toLocaleString("en-IN")}<br />Created {new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                <td><ProductRowActions id={p.id} name={p.name} isActive={p.isActive} /></td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      <Pagination page={page} total={total} basePath="/admin/products" params={{ q: sp.q, category: sp.category, status: sp.status }} />
    </div>
  );
}
