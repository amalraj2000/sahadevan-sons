import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/session";
import { getOrderById } from "@/lib/orders";
import { settingsRepo } from "@/lib/products";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusSelect } from "./StatusSelect";
import { formatPaise } from "@/lib/money";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("orders:manage");
  const { id } = await params;
  const oid = Number(id);
  if (!Number.isInteger(oid)) notFound();
  const [o, s] = await Promise.all([getOrderById(oid), settingsRepo.getSettings()]);
  if (!o) notFound();
  const sym = s.currencySymbol;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2"><Link href="/admin/orders" className="text-sm font-semibold text-brand">← Orders</Link><h1 className="text-xl font-bold">{o.orderNumber}</h1><StatusBadge status={o.status} /></div>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="card space-y-1 p-4 text-sm">
          <h2 className="font-bold">Customer & delivery</h2>
          <p>{o.customerName}</p>
          <p><a className="font-semibold text-brand" href={`tel:${o.customerPhone}`}>{o.customerPhone}</a> · <a className="text-ok font-semibold" target="_blank" rel="noopener noreferrer" href={`https://wa.me/91${o.customerPhone}`}>WhatsApp</a></p>
          <p className="text-muted">{o.house}, {o.street}{o.landmark ? ` (near ${o.landmark})` : ""}</p>
          {o.instructions && <p className="text-muted">Note: {o.instructions}</p>}
          <p className="text-muted">Payment: <strong className="text-ink">Cash on Delivery</strong></p>
          <p className="text-xs text-muted">Placed {new Date(o.createdAt).toLocaleString("en-IN")} · Updated {new Date(o.updatedAt).toLocaleString("en-IN")}</p>
          {o.customerId && <Link className="text-xs font-semibold text-brand" href={`/admin/orders?customer=${o.customerId}`}>All orders by this customer</Link>}
        </section>
        <section className="card space-y-2 p-4"><h2 className="font-bold">Update status</h2><StatusSelect id={o.id} status={o.status} /><p className="text-xs text-muted">Cancelling returns tracked stock and can&apos;t be undone.</p></section>
      </div>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Item</th><th>Unit</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Total</th></tr></thead>
        <tbody>
          {o.items!.map((i) => <tr key={i.id}><td className="font-semibold">{i.name}</td><td>{i.unitLabel}</td><td className="num">{formatPaise(i.unitPricePaise, sym)}</td><td className="num">{i.quantity}</td><td className="num font-semibold">{formatPaise(i.lineTotalPaise, sym)}</td></tr>)}
        </tbody>
        <tfoot>
          <tr><td colSpan={4} className="num">Subtotal</td><td className="num">{formatPaise(o.subtotalPaise, sym)}</td></tr>
          {o.deliveryPaise > 0 && <tr><td colSpan={4} className="num">Delivery</td><td className="num">{formatPaise(o.deliveryPaise, sym)}</td></tr>}
          <tr><td colSpan={4} className="num font-bold">Total</td><td className="num font-extrabold">{formatPaise(o.totalPaise, sym)}</td></tr>
        </tfoot>
      </table></div>
    </div>
  );
}
