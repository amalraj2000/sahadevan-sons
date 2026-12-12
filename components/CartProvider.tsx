"use client";
import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";
import { cartReducer, itemCount, parseStoredCart, subtotal, type CartAction, type CartLine } from "@/lib/cart";

const KEY = "sahadevan.cart.v1";

type Ctx = { lines: CartLine[]; dispatch: (a: CartAction) => void; count: number; subtotalPaise: number; ready: boolean };
const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, []);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    dispatch({ type: "replace", lines: parseStoredCart(localStorage.getItem(KEY)) });
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) dispatch({ type: "replace", lines: parseStoredCart(e.newValue) }); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const value = useMemo<Ctx>(() => ({ lines, dispatch, count: itemCount(lines), subtotalPaise: subtotal(lines), ready }), [lines, ready]);
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
