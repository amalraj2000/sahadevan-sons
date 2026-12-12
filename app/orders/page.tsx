import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { listCustomerOrders } from "@/lib/orders";
import { settingsRepo } from "@/lib/products";
import { StatusBadge } from "@/components/StatusBadge";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "My orders — Sahadevan & Sons" };

export default async function OrdersPage() {
  const me = await getCustomer();
  if (!me) redirect("/login?next=/orders");
  const [orders, s] = await Promise.all([listCustomerOrders(me.id), settingsRepo.getSettings()]);
  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3"><Link href="/" aria-label="Back" className="flex h-10 w-10 items-center justify-center text-2xl">←</Link><h1 className="text-lg font-bold">My orders</h1></header>
      {orders.length === 0 ? <div className="card mt-6 p-8 text-center"><p className="font-semibold">No orders yet</p><Link href="/" className="btn btn-primary mt-4">Start shopping</Link></div> : (
        <ul className="mt-3 space-y-2">
          {orders.map((o) => (
            <li key={o.id}><Link href={`/orders/${o.orderNumber}`} className="card flex items-center justify-between gap-2 p-3">
              <span><span className="block font-bold">{o.orderNumber}</span><span className="text-xs text-muted">{new Date(o.createdAt).toLocaleString("en-IN")} · {o.itemCount} item(s)</span></span>
              <span className="text-right"><span className="block font-bold">{formatPaise(o.totalPaise, s.currencySymbol)}</span><StatusBadge status={o.status} /></span>
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
