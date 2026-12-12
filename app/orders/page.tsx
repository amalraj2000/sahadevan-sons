import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { listCustomerOrdersWithItems } from "@/lib/orders";
import { settingsRepo } from "@/lib/products";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderProgress } from "@/components/OrderProgress";
import { ProductImage } from "@/components/ProductImage";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "My orders — Sahadevan & Sons" };

const TABS = [
  { key: "all", label: "All" }, { key: "active", label: "In progress" }, { key: "delivered", label: "Delivered" }, { key: "cancelled", label: "Cancelled" },
] as const;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await getCustomer();
  if (!me) redirect("/login?next=/orders");
  const { tab = "all" } = await searchParams;
  const [all, s] = await Promise.all([listCustomerOrdersWithItems(me.id), settingsRepo.getSettings()]);
  const sym = s.currencySymbol;
  const orders = all.filter((o) => tab === "active" ? !["delivered", "cancelled"].includes(o.status) : tab === "delivered" ? o.status === "delivered" : tab === "cancelled" ? o.status === "cancelled" : true);
  const count = (k: string) => all.filter((o) => k === "active" ? !["delivered", "cancelled"].includes(o.status) : k === "all" ? true : o.status === k).length;
  const spent = all.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.totalPaise, 0);

  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3"><Link href="/" aria-label="Back" className="flex h-10 w-10 items-center justify-center text-2xl">←</Link><h1 className="flex-1 text-lg font-bold">My orders</h1><Link href="/" className="btn btn-primary btn-sm">Home</Link></header>

      {all.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="card p-3"><p className="text-lg font-extrabold text-brand">{all.length}</p><p className="text-xs text-muted">Orders</p></div>
          <div className="card p-3"><p className="text-lg font-extrabold text-brand">{count("active")}</p><p className="text-xs text-muted">In progress</p></div>
          <div className="card p-3"><p className="text-lg font-extrabold text-brand">{formatPaise(spent, sym)}</p><p className="text-xs text-muted">Total ordered</p></div>
        </div>
      )}

      <nav aria-label="Filter orders" className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === "all" ? "/orders" : `/orders?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${tab === t.key ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{t.label} ({count(t.key)})</Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <div className="card mt-6 p-8 text-center"><p className="font-semibold">{all.length === 0 ? "No orders yet" : "No orders in this view"}</p><Link href="/" className="btn btn-primary mt-4">Start shopping</Link></div>
      ) : (
        <ul className="mt-3 space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="card overflow-hidden">
              <div className="flex items-start justify-between gap-2 border-b border-line p-3">
                <div><p className="font-extrabold">{o.orderNumber}</p><p className="text-xs text-muted">{new Date(o.createdAt).toLocaleString("en-IN")}</p></div>
                <StatusBadge status={o.status} />
              </div>
              <div className="space-y-3 p-3">
                <OrderProgress status={o.status} />
                <ul className="space-y-2">
                  {o.items!.slice(0, 3).map((i) => (
                    <li key={i.id} className="flex items-center gap-3">
                      <ProductImage src={i.imageUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg" />
                      <p className="min-w-0 flex-1 truncate text-sm"><span className="font-semibold">{i.name}</span> <span className="text-muted">{i.unitLabel}</span></p>
                      <p className="shrink-0 text-xs text-muted">{i.quantity} × {formatPaise(i.unitPricePaise, sym)}</p>
                    </li>
                  ))}
                  {o.items!.length > 3 && <li className="text-xs font-semibold text-muted">+ {o.items!.length - 3} more item(s)</li>}
                </ul>
                <div className="rounded-lg bg-surface p-3 text-xs text-muted">
                  <p><strong className="text-ink">Deliver to:</strong> {o.customerName} · +91 {o.customerPhone}</p>
                  <p>{o.house}, {o.street}{o.landmark ? ` (near ${o.landmark})` : ""}</p>
                  {o.instructions && <p>Note: {o.instructions}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-line p-3">
                <p className="text-sm"><span className="text-muted">{o.itemCount} item(s) · </span><span className="font-extrabold">{formatPaise(o.totalPaise, sym)}</span>{o.deliveryPaise > 0 && <span className="text-xs text-muted"> (incl. {formatPaise(o.deliveryPaise, sym)} delivery)</span>}<span className="text-xs text-muted"> · Cash on delivery</span></p>
                <Link href={`/orders/${o.orderNumber}`} className="btn btn-outline btn-sm">View details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Link href="/" className="btn btn-outline mt-5 w-full">← Back to home</Link>
    </div>
  );
}
