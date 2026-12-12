import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { getCustomerOrder } from "@/lib/orders";
import { settingsRepo } from "@/lib/products";
import { buildOrderMessage, normalizeWhatsappNumber, whatsappUrl } from "@/lib/whatsapp";
import { OrderProgress } from "@/components/OrderProgress";
import { StatusBadge } from "@/components/StatusBadge";
import { ProductImage } from "@/components/ProductImage";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ new?: string }> }) {
  const { number } = await params;
  const { new: isNew } = await searchParams;
  const me = await getCustomer();
  if (!me) redirect(`/login?next=${encodeURIComponent("/orders")}`);
  const [o, s] = await Promise.all([getCustomerOrder(me.id, number), settingsRepo.getSettings()]);
  if (!o) notFound();
  const sym = s.currencySymbol;
  const wa = normalizeWhatsappNumber(s.whatsappNumber) ?? normalizeWhatsappNumber(process.env.DEFAULT_WHATSAPP_NUMBER);
  const waLink = wa
    ? whatsappUrl(wa, buildOrderMessage({
        storeName: s.storeName, customer: { name: o.customerName, phone: o.customerPhone, house: o.house, street: o.street, landmark: o.landmark, instructions: o.instructions },
        lines: o.items!, subtotalPaise: o.subtotalPaise, deliveryPaise: o.deliveryPaise, totalPaise: o.totalPaise, symbol: sym,
        orderNumber: o.orderNumber,
      }))
    : null;
  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3"><Link href="/orders" aria-label="My orders" className="flex h-10 w-10 items-center justify-center text-2xl">←</Link><h1 className="text-lg font-bold">Order {o.orderNumber}</h1></header>
      {isNew && (
        <div role="status" className="mt-3 rounded-2xl border border-green-200 bg-green-50 p-4">
          <p className="font-extrabold text-ok">Order placed!</p>
          <p className="text-sm">{s.storeName} has received your order and will confirm it shortly. You can track it here.</p>
          {waLink && <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-3 w-full">Also send this order on WhatsApp</a>}
        </div>
      )}
      <section className="card mt-3 p-4 text-sm">
        <div className="flex items-center justify-between"><StatusBadge status={o.status} /><span className="text-xs text-muted">{new Date(o.createdAt).toLocaleString("en-IN")}</span></div>
        <div className="mt-4"><OrderProgress status={o.status} /></div>
        <p className="mt-4 font-semibold">Delivering to</p>
        <p>{o.customerName} · +91 {o.customerPhone}</p>
        <p className="text-muted">{o.house}, {o.street}{o.landmark ? ` (near ${o.landmark})` : ""}</p>
        {o.instructions && <p className="mt-1 text-muted">Note: {o.instructions}</p>}
        <p className="mt-1 text-muted">Payment: <strong className="text-ink">Cash on Delivery</strong></p>
      </section>
      <ul className="card mt-3 divide-y divide-line">
        {o.items!.map((i) => (
          <li key={i.id} className="flex items-center gap-3 p-3">
            <ProductImage src={i.imageUrl} alt={i.name} className="h-12 w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{i.name}</p><p className="text-xs text-muted">{i.unitLabel} · {i.quantity} × {formatPaise(i.unitPricePaise, sym)}</p></div>
            <p className="font-bold">{formatPaise(i.lineTotalPaise, sym)}</p>
          </li>
        ))}
      </ul>
      <dl className="card mt-3 space-y-1 p-4 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(o.subtotalPaise, sym)}</dd></div>
        {o.deliveryPaise > 0 && <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPaise(o.deliveryPaise, sym)}</dd></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold"><dt>Total</dt><dd>{formatPaise(o.totalPaise, sym)}</dd></div>
      </dl>
      {!isNew && waLink && o.status === "new" && <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-3 w-full">Message the shop on WhatsApp</a>}
    </div>
  );
}
