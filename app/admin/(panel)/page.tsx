import Link from "next/link";
import { catalog } from "@/lib/products";
import { requireAdminPage } from "@/lib/auth/session";
import { formatPaise } from "@/lib/money";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireAdminPage();
  const sp = await searchParams;
  const s = await catalog.getStats();
  const tiles = [
    { label: "Active products", value: s.activeProducts },
    { label: "Categories", value: s.categories },
    { label: "Out of stock", value: s.outOfStock },
  ];
  return (
    <div className="space-y-4">
      {sp.denied && <p role="alert" className="rounded-lg bg-brand-soft p-3 text-sm font-medium text-brand-dark">You don&apos;t have permission to open that page.</p>}
      <h1 className="text-xl font-bold">Hello, {me.name}</h1>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((t) => <div key={t.label} className="card p-3 text-center"><p className="text-2xl font-extrabold text-brand">{t.value}</p><p className="text-xs text-muted">{t.label}</p></div>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/products/new" className="btn btn-primary">+ Add product</Link>
        <Link href="/admin/categories" className="btn btn-outline">Manage categories</Link>
      </div>
      <section className="card">
        <h2 className="border-b border-line p-3 font-bold">Recently updated products</h2>
        {s.recent.length === 0 ? <p className="p-4 text-sm text-muted">No products yet.</p> : (
          <ul className="divide-y divide-line">
            {s.recent.map((p) => (
              <li key={p.id}><Link href={`/admin/products/${p.id}/edit`} className="flex items-center justify-between gap-2 p-3 hover:bg-surface">
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{p.name} <span className="font-normal text-muted">{p.unitLabel}</span></span><span className="text-xs text-muted">{p.categoryName} · updated {new Date(p.updatedAt).toLocaleString("en-IN")}</span></span>
                <span className="text-sm font-bold">{formatPaise(p.pricePaise)}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
