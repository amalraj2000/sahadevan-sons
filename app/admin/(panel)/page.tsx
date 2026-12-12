import Link from "next/link";
import { catalog, settingsRepo } from "@/lib/products";
import { requireAdminPage } from "@/lib/auth/session";
import { listOrders, orderStats } from "@/lib/orders";
import { StatusBadge } from "@/components/StatusBadge";
import { formatPaise } from "@/lib/money";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireAdminPage();
  const sp = await searchParams;
  const [s, o, recent, settings] = await Promise.all([catalog.getStats(), orderStats(), listOrders({}), settingsRepo.getSettings()]);
  const tiles = [
    { label: "New orders", value: o.newOrders, href: "/admin/orders?status=new" },
    { label: "Orders today", value: o.today, href: "/admin/orders" },
    { label: "Sales today", value: formatPaise(o.revenueTodayPaise, settings.currencySymbol), href: "/admin/orders" },
    { label: "Customers", value: o.customers, href: "/admin/customers" },
    { label: "Active products", value: s.activeProducts, href: "/admin/products?status=active" },
    { label: "Out of stock", value: s.outOfStock, href: "/admin/products?status=out" },
  ];
  return (
    <div className="space-y-4">
      {sp.denied && <p role="alert" className="rounded-lg bg-brand-soft p-3 text-sm font-medium text-brand-dark">You don&apos;t have permission to open that page.</p>}
      <h1 className="text-xl font-bold">Hello, {me.name}</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => <Link key={t.label} href={t.href} className="card p-3 hover:border-brand"><p className="text-xl font-extrabold text-brand">{t.value}</p><p className="text-xs text-muted">{t.label}</p></Link>)}
      </div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/products/new" className="btn btn-primary">+ Add product</Link><Link href="/admin/categories" className="btn btn-outline">Manage categories</Link></div>
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Recent orders</h2><Link href="/admin/orders" className="text-sm font-semibold text-brand">View all</Link></div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="num">Total</th><th>Placed</th></tr></thead>
          <tbody>
            {recent.length === 0 && <tr><td colSpan={5} className="text-center text-muted">No orders yet.</td></tr>}
            {recent.slice(0, 8).map((r) => (
              <tr key={r.id}><td><Link className="font-semibold text-brand" href={`/admin/orders/${r.id}`}>{r.orderNumber}</Link></td><td>{r.customerName}<br /><span className="text-xs text-muted">{r.customerPhone}</span></td><td><StatusBadge status={r.status} /></td><td className="num font-semibold">{formatPaise(r.totalPaise, settings.currencySymbol)}</td><td className="text-xs text-muted">{new Date(r.createdAt).toLocaleString("en-IN")}</td></tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </div>
  );
}
