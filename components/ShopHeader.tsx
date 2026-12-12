"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { Logo } from "./Logo";

export type ShopCustomer = { name: string; phone: string } | null;

function telHref(phone: string) {
  const d = phone.replace(/\D/g, "");
  return `tel:${d.length === 10 ? "+91" + d : d.startsWith("91") ? "+" + d : d}`;
}

export function ShopHeader({ storeName, area, phone, customer, children }: { storeName: string; area?: string | null; phone?: string | null; customer: ShopCustomer; children?: React.ReactNode }) {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      {phone && (
        <a href={telHref(phone)} className="flex items-center justify-center gap-2 bg-brand-dark px-3 py-1.5 text-center text-xs font-semibold text-white sm:text-sm" aria-label={`Call ${phone} for home delivery`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.4-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>
          <span>Home delivery · Call <strong className="underline">{phone}</strong></span>
        </a>
      )}
      <div className="mx-auto max-w-6xl px-3 pt-2 pb-2">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2" aria-label={`${storeName} home`}>
            <Logo />
            <span className="min-w-0">
              <span className="block truncate text-base font-extrabold leading-tight text-brand-dark">{storeName}</span>
              {area && <span className="block truncate text-xs text-muted">Delivers: {area}</span>}
            </span>
          </Link>
          <Link href={customer ? "/account" : "/login"} className="flex h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold hover:bg-surface" aria-label={customer ? "My account" : "Log in"}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
            <span className="hidden sm:inline">{customer ? customer.name || customer.phone : "Log in"}</span>
          </Link>
          <Link href="/checkout" aria-label={`Cart, ${count} items`} className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.4 11h11l2-8H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /></svg>
            {count > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-white bg-ink px-1 text-center text-xs font-bold leading-4 text-white">{count}</span>}
          </Link>
        </div>
        {children}
      </div>
    </header>
  );
}
