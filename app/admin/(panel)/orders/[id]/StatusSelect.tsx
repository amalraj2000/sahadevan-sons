"use client";
import { useState, useTransition } from "react";
import { updateOrderStatusAction } from "../../../actions";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/orders";

export function StatusSelect({ id, status }: { id: number; status: OrderStatus }) {
  const [val, setVal] = useState(status);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <select className="input" value={val} disabled={pending || status === "cancelled"} aria-label="Order status" onChange={(e) => {
        const next = e.target.value as OrderStatus;
        if (next === "cancelled" && !confirm("Cancel this order? This can't be undone.")) return;
        setVal(next);
        start(async () => { const r = await updateOrderStatusAction(id, next); if (r.error) { setErr(r.error); setVal(status); } else setErr(null); });
      }}>
        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
      </select>
      {err && <p role="alert" className="text-sm font-medium text-brand-dark">{err}</p>}
    </div>
  );
}
