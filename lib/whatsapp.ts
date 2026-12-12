import { formatPaise } from "./money";
export type Customer = { name: string; phone: string; house: string; street: string; landmark?: string | null; instructions?: string | null };

export type OrderLine = { name: string; unitLabel: string; unitPricePaise: number; quantity: number };

export function normalizeWhatsappNumber(input: string | null | undefined): string | null {
  if (!input) return null;
  let d = input.replace(/\D/g, "");
  if (d.length === 10) d = "91" + d;
  if (d.length === 11 && d.startsWith("0")) d = "91" + d.slice(1);
  return /^\d{11,15}$/.test(d) ? d : null;
}

export function buildOrderMessage(opts: {
  storeName: string;
  customer: Customer;
  lines: OrderLine[];
  subtotalPaise: number;
  deliveryPaise?: number;
  totalPaise: number;
  symbol?: string;
  orderNumber?: string;
}): string {
  const { storeName, customer: c, lines, symbol = "₹" } = opts;
  const items = lines.reduce((n, l) => n + l.quantity, 0);
  const address = [c.house, c.street].filter(Boolean).join(", ");
  const out: string[] = [
    `NEW ORDER - ${storeName.toUpperCase()}${opts.orderNumber ? ` (#${opts.orderNumber})` : ""}`,
    "",
    "Customer Details",
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Address: ${address}`,
  ];
  if (c.landmark) out.push(`Landmark: ${c.landmark}`);
  if (c.instructions) out.push(`Instructions: ${c.instructions}`);
  out.push("", "ORDER ITEMS");
  lines.forEach((l, i) => {
    const label = [l.name, l.unitLabel].filter(Boolean).join(" ");
    out.push(`${i + 1}. ${label} x ${l.quantity} = ${formatPaise(l.unitPricePaise * l.quantity, symbol)}`);
  });
  out.push("", `Total Items: ${items}`);
  if (opts.deliveryPaise && opts.deliveryPaise > 0) {
    out.push(`Items Subtotal: ${formatPaise(opts.subtotalPaise, symbol)}`);
    out.push(`Delivery Charge: ${formatPaise(opts.deliveryPaise, symbol)}`);
    out.push(`Order Total: ${formatPaise(opts.totalPaise, symbol)}`);
  } else {
    out.push(`Order Subtotal: ${formatPaise(opts.subtotalPaise, symbol)}`);
  }
  out.push("Payment: Cash on Delivery");
  out.push("", "Please confirm product availability and delivery.");
  return out.join("\n");
}

export function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
