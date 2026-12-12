"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useCart } from "./CartProvider";
import { CustomerLoginForm } from "./LoginForm";
import { ProductImage } from "./ProductImage";
import { computeTotals, lineTotal } from "@/lib/cart";
import { placeOrderSchema, fieldErrors } from "@/lib/checkout";
import { formatPaise } from "@/lib/money";
import { placeOrderAction } from "@/app/customer-actions";
import type { Address } from "@/lib/customers";

type Store = { name: string; symbol: string; deliveryChargePaise: number | null; minimumOrderPaise: number | null; deliveryInstructions: string | null };

export function CheckoutClient({ store, customer, addresses }: { store: Store; customer: { name: string; phone: string } | null; addresses: Address[] }) {
  const router = useRouter();
  const { lines, dispatch, ready } = useCart();
  const [name, setName] = useState(customer?.name ?? "");
  const [addrId, setAddrId] = useState<number | "new">(addresses[0]?.id ?? "new");
  const [addr, setAddr] = useState({ label: "Home" as "Home" | "Work" | "Other", house: "", street: "", landmark: "" });
  const [instructions, setInstructions] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, start] = useTransition();

  useEffect(() => { if (addresses.length && addrId === "new" && !addr.house) setAddrId(addresses[0].id); }, [addresses]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = computeTotals(lines, { deliveryChargePaise: store.deliveryChargePaise, minimumOrderPaise: store.minimumOrderPaise });

  function place(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null); setIssues([]);
    if (!lines.length) { setBanner("Your cart is empty."); return; }
    const payload = {
      name, instructions,
      items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, expectedPricePaise: l.unitPricePaise })),
      ...(addrId === "new" ? { address: addr } : { addressId: addrId }),
    };
    const parsed = placeOrderSchema.safeParse(payload);
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); setBanner("Please fix the highlighted fields."); return; }
    setErrors({});
    if (totals.belowMinimum) { setBanner(`Minimum order is ${formatPaise(store.minimumOrderPaise!, store.symbol)}. Add ${formatPaise(totals.shortfallPaise, store.symbol)} more.`); return; }
    start(async () => {
      const res = await placeOrderAction(payload);
      if (res.ok) {
        dispatch({ type: "clear" });
        // The order is saved; now hand the customer straight to WhatsApp with the order pre-filled.
        if (res.whatsappUrl) window.location.href = res.whatsappUrl;
        else router.push(`/orders/${res.orderNumber}?new=1`);
        return;
      }
      setBanner(res.error);
      if (res.fieldErrors) setErrors(res.fieldErrors);
      if (res.issues) setIssues(res.issues.map((i) => i.message));
      if (res.refreshed) dispatch({ type: "replace", lines: res.refreshed });
      if (res.needLogin) router.refresh();
    });
  }

  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="mt-1 text-xs font-medium text-brand-dark">{errors[k]}</p> : null);

  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3">
        <Link href="/" aria-label="Back to shop" className="flex h-10 w-10 items-center justify-center rounded-lg text-2xl">←</Link>
        <h1 className="text-lg font-bold">Your cart</h1>
      </header>

      {!ready ? <div className="skeleton mt-3 h-40 rounded-2xl" /> : lines.length === 0 ? (
        <div className="card mt-6 p-8 text-center"><p className="font-semibold">Your cart is empty</p><Link href="/" className="btn btn-primary mt-4">Start shopping</Link></div>
      ) : (
        <>
          <ul className="card mt-3 divide-y divide-line">
            {lines.map((l) => (
              <li key={l.productId} className="flex gap-3 p-3">
                <ProductImage src={l.imageUrl} alt={l.name} className="h-16 w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${l.productId}`} className="block truncate text-sm font-semibold">{l.name}</Link>
                  <p className="text-xs text-muted">{l.unitLabel} · {formatPaise(l.unitPricePaise, store.symbol)} each</p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex h-9 items-center rounded-lg bg-brand text-white" role="group" aria-label={`Quantity of ${l.name}`}>
                      <button type="button" className="h-9 w-10 text-xl font-bold" aria-label={`Decrease ${l.name}`} onClick={() => dispatch({ type: "set", productId: l.productId, quantity: l.quantity - 1 })}>−</button>
                      <span className="min-w-6 text-center font-bold">{l.quantity}</span>
                      <button type="button" className="h-9 w-10 text-xl font-bold" aria-label={`Increase ${l.name}`} onClick={() => dispatch({ type: "set", productId: l.productId, quantity: l.quantity + 1 })}>+</button>
                    </div>
                    <span className="font-bold">{formatPaise(lineTotal(l), store.symbol)}</span>
                  </div>
                </div>
                <button type="button" className="self-start p-1 text-xl text-muted" aria-label={`Remove ${l.name}`} onClick={() => dispatch({ type: "remove", productId: l.productId })}>×</button>
              </li>
            ))}
          </ul>

          <dl className="card mt-3 space-y-1 p-4 text-sm">
            <div className="flex justify-between"><dt>Total items</dt><dd className="font-semibold">{totals.items}</dd></div>
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{formatPaise(totals.subtotalPaise, store.symbol)}</dd></div>
            {totals.deliveryPaise > 0 && <div className="flex justify-between"><dt>Delivery charge</dt><dd className="font-semibold">{formatPaise(totals.deliveryPaise, store.symbol)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">To pay on delivery</dt><dd className="font-extrabold text-brand-dark">{formatPaise(totals.totalPaise, store.symbol)}</dd></div>
            <p className="text-xs text-muted">Payment: <strong>Cash on Delivery</strong> — pay when your order arrives.</p>
            {totals.belowMinimum && <p className="pt-1 text-xs font-medium text-brand-dark">Minimum order is {formatPaise(store.minimumOrderPaise!, store.symbol)} — add {formatPaise(totals.shortfallPaise, store.symbol)} more.</p>}
          </dl>

          {!customer ? (
            <section className="card mt-3 p-4">
              <h2 className="font-bold">Log in to place your order</h2>
              <p className="mb-3 text-sm text-muted">Just your mobile number — no password. Your cart is kept.</p>
              <CustomerLoginForm next="/checkout" compact />
            </section>
          ) : (
            <form onSubmit={place} noValidate className="mt-3 space-y-3">
              <section className="card space-y-3 p-4">
                <h2 className="font-bold">Delivery details</h2>
                <p className="text-sm text-muted">Mobile: <strong>+91 {customer.phone}</strong></p>
                <div>
                  <label className="label" htmlFor="name">Your name</label>
                  <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
                  <Err k="name" />
                </div>
                {addresses.length > 0 && (
                  <fieldset className="space-y-2">
                    <legend className="label">Deliver to</legend>
                    {addresses.map((a) => (
                      <label key={a.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${addrId === a.id ? "border-brand bg-brand-soft" : "border-line"}`}>
                        <input type="radio" name="addr" className="mt-1 accent-[#D71920]" checked={addrId === a.id} onChange={() => setAddrId(a.id)} />
                        <span><strong>{a.label}</strong><br />{a.house}, {a.street}{a.landmark ? ` (near ${a.landmark})` : ""}</span>
                      </label>
                    ))}
                    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-semibold ${addrId === "new" ? "border-brand bg-brand-soft" : "border-line"}`}>
                      <input type="radio" name="addr" className="accent-[#D71920]" checked={addrId === "new"} onChange={() => setAddrId("new")} /> + Add a new address
                    </label>
                  </fieldset>
                )}
                {addrId === "new" && (
                  <div className="space-y-3">
                    <div className="flex gap-2" role="group" aria-label="Address type">
                      {(["Home", "Work", "Other"] as const).map((l) => <button key={l} type="button" aria-pressed={addr.label === l} onClick={() => setAddr({ ...addr, label: l })} className={`rounded-full border px-4 py-2 text-sm font-semibold ${addr.label === l ? "border-brand bg-brand text-white" : "border-line"}`}>{l}</button>)}
                    </div>
                    <div><label className="label" htmlFor="house">House name / number</label><input id="house" className="input" value={addr.house} onChange={(e) => setAddr({ ...addr, house: e.target.value })} autoComplete="address-line1" aria-invalid={!!errors.house} /><Err k="house" /></div>
                    <div><label className="label" htmlFor="street">Street / locality</label><input id="street" className="input" value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} autoComplete="address-line2" aria-invalid={!!errors.street} /><Err k="street" /></div>
                    <div><label className="label" htmlFor="landmark">Landmark (optional)</label><input id="landmark" className="input" value={addr.landmark} onChange={(e) => setAddr({ ...addr, landmark: e.target.value })} /></div>
                  </div>
                )}
                <div>
                  <label className="label" htmlFor="instructions">Delivery instructions (optional)</label>
                  <textarea id="instructions" className="input" rows={2} maxLength={300} value={instructions} onChange={(e) => setInstructions(e.target.value)} />
                </div>
                {store.deliveryInstructions && <p className="text-xs text-muted">{store.deliveryInstructions}</p>}
              </section>

              {banner && (
                <div role="alert" className="rounded-xl border border-[#f3b9bc] bg-brand-soft p-3 text-sm text-brand-dark">
                  <p className="font-semibold">{banner}</p>
                  {issues.length > 0 && <ul className="mt-1 list-disc pl-5">{issues.map((m) => <li key={m}>{m}</li>)}</ul>}
                </div>
              )}
              <button type="submit" className="btn btn-primary h-14 w-full text-base" disabled={busy}>{busy ? "Placing your order…" : `Place order on WhatsApp · ${formatPaise(totals.totalPaise, store.symbol)}`}</button>
              <p className="text-center text-xs text-muted">Your order is saved, then WhatsApp opens with your order and address filled in. <strong>Press Send</strong> in WhatsApp so the shop receives it.</p>
              <Link href="/" className="btn btn-outline w-full">Continue Shopping</Link>
            </form>
          )}
        </>
      )}
    </div>
  );
}
