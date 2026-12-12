"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { Logo } from "./Logo";

export type ShopCustomer = { name: string; phone: string } | null;

export function ShopHeader({ storeName, area, customer, children }: { storeName: string; area?: string | null; customer: ShopCustomer; children?: React.ReactNode }) {
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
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
