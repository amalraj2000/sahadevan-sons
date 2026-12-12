import type { OrderStatus } from "@/lib/orders";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Placed" }, { key: "confirmed", label: "Confirmed" }, { key: "packed", label: "Packed" },
  { key: "out_for_delivery", label: "On the way" }, { key: "delivered", label: "Delivered" },
];

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (status === "cancelled") return <p className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-semibold text-muted">This order was cancelled.</p>;
  const idx = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s.key} className="relative flex flex-1 flex-col items-center text-center" aria-current={i === idx ? "step" : undefined}>
          {i > 0 && <span className={`absolute right-1/2 top-2.5 h-0.5 w-full ${i <= idx ? "bg-ok" : "bg-line"}`} aria-hidden />}
          <span className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${i <= idx ? "bg-ok text-white" : "bg-line text-muted"}`}>{i <= idx ? "✓" : ""}</span>
          <span className={`mt-1 text-[10px] leading-tight ${i === idx ? "font-bold text-ink" : "text-muted"}`}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
