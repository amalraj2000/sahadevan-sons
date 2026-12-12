"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";
import { computeTotals, lineTotal } from "@/lib/cart";
import { customerSchema, fieldErrors } from "@/lib/checkout";
import { formatPaise } from "@/lib/money";
import { prepareOrderAction } from "@/app/checkout/actions";

type Store = { name: string; symbol: string; deliveryChargePaise: number | null; minimumOrderPaise: number | null; deliveryInstructions: string | null; phone: string | null };
const EMPTY = { name: "", phone: "", house: "", street: "", landmark: "", instructions: "" };
const DETAILS_KEY = "sahadevan.details.v1";
const PENDING_KEY = "sahadevan.pending.v1";
type Pending = { url: string; total: number; items: number; at: number };

export function CheckoutClient({ store }: { store: Store }) {
  const { lines, dispatch, ready } = useCart();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, start] = useTransition();

  useEffect(() => {
    try {
      const d = localStorage.getItem(DETAILS_KEY);
      if (d) setForm({ ...EMPTY, ...JSON.parse(d) });
      const p = localStorage.getItem(PENDING_KEY);
      if (p) setPending(JSON.parse(p));
    } catch { /* ignore corrupt storage */ }
  }, []);

  const totals = computeTotals(lines, { deliveryChargePaise: store.deliveryChargePaise, minimumOrderPaise: store.minimumOrderPaise });
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null); setIssues([]);
    if (!lines.length) { setBanner("Your cart is empty. Add some items first."); return; }
    const parsed = customerSchema.safeParse(form);
    if (!parsed.success) { setErrors(fieldErrors(parsed.error)); setBanner("Please fix the highlighted fields."); return; }
    setErrors({});
    if (totals.belowMinimum) { setBanner(`Minimum order is ${formatPaise(store.minimumOrderPaise!, store.symbol)}. Add ${formatPaise(totals.shortfallPaise, store.symbol)} more.`); return; }
    localStorage.setItem(DETAILS_KEY, JSON.stringify(form));

    start(async () => {
      const res = await prepareOrderAction({
        customer: form,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, expectedPricePaise: l.unitPricePaise })),
      });
      if (!res.ok) {
        setBanner(res.error);
        if (res.fieldErrors) setErrors(res.fieldErrors);
        if (res.issues) setIssues(res.issues.map((i) => i.message));
        if (res.refreshed) {
          // adopt server prices/quantities; drop unavailable items
          dispatch({ type: "replace", lines: res.refreshed.map((r) => ({ productId: r.productId, name: r.name, unitLabel: r.unitLabel, unitPricePaise: r.unitPricePaise, imageUrl: r.imageUrl, quantity: r.quantity })) });
        }
        return;
      }
      // Keep the cart + a recoverable summary until the customer confirms they sent it.
      const p: Pending = { url: res.whatsappUrl, total: res.totalPaise, items: res.items, at: Date.now() };
      localStorage.setItem(PENDING_KEY, JSON.stringify(p));
      setPending(p);
      window.location.href = res.whatsappUrl;
    });
  }

  function finish() {
    localStorage.removeItem(PENDING_KEY);
    dispatch({ type: "clear" });
    setPending(null);
  }
  function dismissPending() { localStorage.removeItem(PENDING_KEY); setPending(null); }

  const err = (k: string) => errors[k];
  const field = (k: keyof typeof EMPTY, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={k}>{label}</label>
      <input id={k} className="input" value={form[k]} onChange={set(k)} aria-invalid={!!err(k)} aria-describedby={err(k) ? `${k}-err` : undefined} {...props} />
      {err(k) && <p id={`${k}-err`} className="mt-1 text-xs font-medium text-brand-dark">{err(k)}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3">
        <Link href="/" aria-label="Back to shop" className="flex h-10 w-10 items-center justify-center rounded-lg text-2xl">←</Link>
        <h1 className="text-lg font-bold">Your cart</h1>
      </header>

      {pending && (
        <section className="card mt-3 border-ok p-4" role="status">
          <h2 className="font-bold text-ok">Did you press Send in WhatsApp?</h2>
          <p className="mt-1 text-sm text-muted">Your order of {pending.items} item(s), {formatPaise(pending.total, store.symbol)}, is only placed once you send the message in WhatsApp. {store.name} will confirm availability with you.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button className="btn btn-primary" onClick={finish}>Yes, I sent it — clear my cart</button>
            <a className="btn btn-outline" href={pending.url} target="_blank" rel="noopener noreferrer">Open WhatsApp again</a>
            <button className="btn btn-outline" onClick={dismissPending}>Not yet, keep editing</button>
          </div>
        </section>
      )}

      {!ready ? (
        <div className="skeleton mt-3 h-40 rounded-2xl" />
      ) : lines.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <p className="font-semibold">Your cart is empty</p>
          <Link href="/" className="btn btn-primary mt-4">Start shopping</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <ul className="card mt-3 divide-y divide-line">
            {lines.map((l) => (
              <li key={l.productId} className="flex gap-3 p-3">
                <ProductImage src={l.imageUrl} alt={l.name} className="h-16 w-16 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{l.name}</p>
                  <p className="text-xs text-muted">{l.unitLabel} · {formatPaise(l.unitPricePaise, store.symbol)} each</p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex h-10 items-center rounded-lg border border-line" role="group" aria-label={`Quantity of ${l.name}`}>
                      <button type="button" className="h-10 w-10 text-xl font-bold text-brand" aria-label={`Decrease ${l.name}`} onClick={() => dispatch({ type: "set", productId: l.productId, quantity: l.quantity - 1 })}>−</button>
                      <span className="min-w-8 text-center font-bold">{l.quantity}</span>
                      <button type="button" className="h-10 w-10 text-xl font-bold text-brand" aria-label={`Increase ${l.name}`} onClick={() => dispatch({ type: "set", productId: l.productId, quantity: l.quantity + 1 })}>+</button>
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
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Order total</dt><dd className="font-extrabold text-brand-dark">{formatPaise(totals.totalPaise, store.symbol)}</dd></div>
            {totals.belowMinimum && <p className="pt-1 text-xs font-medium text-brand-dark">Minimum order is {formatPaise(store.minimumOrderPaise!, store.symbol)} — add {formatPaise(totals.shortfallPaise, store.symbol)} more.</p>}
          </dl>

          <fieldset className="card mt-3 space-y-3 p-4">
            <legend className="sr-only">Delivery details</legend>
            <h2 className="font-bold">Delivery details</h2>
            {field("name", "Full name", { autoComplete: "name" })}
            {field("phone", "Mobile number", { type: "tel", inputMode: "numeric", autoComplete: "tel", placeholder: "10-digit number", maxLength: 15 })}
            {field("house", "House name / number", { autoComplete: "address-line1" })}
            {field("street", "Street / locality", { autoComplete: "address-line2" })}
            {field("landmark", "Landmark (optional)")}
            <div>
              <label className="label" htmlFor="instructions">Delivery instructions (optional)</label>
              <textarea id="instructions" className="input" rows={2} value={form.instructions} onChange={set("instructions")} maxLength={300} />
            </div>
            {store.deliveryInstructions && <p className="text-xs text-muted">{store.deliveryInstructions}</p>}
          </fieldset>

          {banner && (
            <div role="alert" className="mt-3 rounded-xl border border-[#f3b9bc] bg-brand-soft p-3 text-sm text-brand-dark">
              <p className="font-semibold">{banner}</p>
              {issues.length > 0 && <ul className="mt-1 list-disc pl-5">{issues.map((m) => <li key={m}>{m}</li>)}</ul>}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button type="submit" className="btn btn-primary h-14 text-base" disabled={busy}>
              {busy ? "Preparing your order…" : "Order on WhatsApp"}
            </button>
            <p className="text-center text-xs text-muted">WhatsApp will open with your order filled in. <strong>Please press Send</strong> there to place it — the shop only gets your order after you send the message.</p>
            <Link href="/" className="btn btn-outline">Continue Shopping</Link>
          </div>
        </form>
      )}
    </div>
  );
}
