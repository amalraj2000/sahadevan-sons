import { STATUS_LABEL, type OrderStatus } from "@/lib/orders";

const TONE: Record<OrderStatus, string> = {
  new: "bg-amber-50 text-amber-800", confirmed: "bg-blue-50 text-blue-800", packed: "bg-indigo-50 text-indigo-800",
  out_for_delivery: "bg-purple-50 text-purple-800", delivered: "bg-green-50 text-ok", cancelled: "bg-gray-100 text-muted",
};
export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
