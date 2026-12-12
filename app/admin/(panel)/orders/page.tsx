import { IconLink } from "@/components/admin/Icons";
import { requireAdminPage } from "@/lib/auth/session";
import { listOrders, ORDER_STATUSES, STATUS_LABEL } from "@/lib/orders";
import { settingsRepo } from "@/lib/products";
import { StatusBadge } from "@/components/StatusBadge";
import { formatPaise } from "@/lib/money";

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; customer?: string }> }) {
  await requireAdminPage("orders:manage");
  const sp = await searchParams;
  const [orders, s] = await Promise.all([listOrders({ status: sp.status, q: sp.q?.trim() || undefined, customerId: Number(sp.customer) || undefined }), settingsRepo.getSettings()]);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Orders</h1>
      <form action="/admin/orders" className="card grid gap-2 p-3 sm:grid-cols-4">
        <input name="q" defaultValue={sp.q} placeholder="Order #, name or phone" aria-label="Search orders" className="input sm:col-span-2" />
        <select name="status" defaultValue={sp.status ?? ""} className="input" aria-label="Status"><option value="">All statuses</option>{ORDER_STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}</select>
        <button className="btn btn-outline">Filter</button>
      </form>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Order</th><th>Customer</th><th>Phone</th><th className="num">Items</th><th className="num">Total</th><th>Status</th><th>Placed</th><th>Actions</th></tr></thead>
        <tbody>
          {orders.length === 0 && <tr><td colSpan={8} className="text-center text-muted">No orders found.</td></tr>}
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="font-semibold">{o.orderNumber}</td><td>{o.customerName}</td><td>{o.customerPhone}</td><td className="num">{o.itemCount}</td>
              <td className="num font-semibold">{formatPaise(o.totalPaise, s.currencySymbol)}</td><td><StatusBadge status={o.status} /></td>
              <td className="text-xs text-muted">{new Date(o.createdAt).toLocaleString("en-IN")}</td>
              <td><IconLink kind="view" href={`/admin/orders/${o.id}`} label={`View order ${o.orderNumber}`} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
