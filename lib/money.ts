/** All money is stored as integer paise. */
export function formatPaise(paise: number, symbol = "₹"): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const p = String(abs % 100).padStart(2, "0");
  // Indian digit grouping: 12,34,567
  const s = String(rupees);
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3 : last3;
  return `${sign}${symbol}${grouped}.${p}`;
}

/** Parse a rupee string like "125", "125.5", "1,250.00" into paise. Returns null when invalid. */
export function parseRupeesToPaise(input: string | null | undefined): number | null {
  if (input == null) return null;
  const t = input.trim().replace(/,/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  const [r, f = ""] = t.split(".");
  return Number(r) * 100 + Number((f + "00").slice(0, 2));
}

export function paiseToInput(paise: number | null | undefined): string {
  if (paise == null) return "";
  return (paise / 100).toFixed(2);
}
