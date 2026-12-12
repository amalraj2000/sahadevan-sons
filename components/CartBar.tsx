"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { formatPaise } from "@/lib/money";

export function CartBar({ symbol }: { symbol: string }) {
  const { count, subtotalPaise } = useCart();
  if (count === 0) return null;
  return (
    <Link href="/checkout" data-cartbar className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-xl items-center justify-between rounded-2xl bg-brand px-4 py-3 text-white shadow-lg">
      <span className="font-semibold">{count} item{count > 1 ? "s" : ""} · {formatPaise(subtotalPaise, symbol)}</span>
      <span className="font-bold">View cart →</span>
    </Link>
  );
}
