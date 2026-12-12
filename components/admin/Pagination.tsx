import Link from "next/link";

export const PAGE_SIZE = 10;

export function parsePage(v: string | undefined): number {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

function pagesToShow(page: number, total: number): (number | "…")[] {
  const set = new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push("…"); out.push(n); });
  return out;
}

export function Pagination({ page, total, pageSize = PAGE_SIZE, basePath, params = {} }: { page: number; total: number; pageSize?: number; basePath: string; params?: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const cur = Math.min(page, pages);
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = (cur - 1) * pageSize + 1, to = Math.min(cur * pageSize, total);
  const item = "flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-semibold";
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-2 sm:flex-row">
      <p className="text-xs text-muted">Showing {from}–{to} of {total}</p>
      <ul className="flex flex-wrap items-center gap-1">
        <li>{cur > 1 ? <Link href={href(cur - 1)} className={`${item} border-line bg-white`} aria-label="Previous page">‹</Link> : <span className={`${item} border-line bg-white opacity-40`} aria-hidden>‹</span>}</li>
        {pagesToShow(cur, pages).map((p, i) => (
          <li key={`${p}-${i}`}>{p === "…" ? <span className="px-1 text-muted">…</span> : <Link href={href(p)} aria-current={p === cur ? "page" : undefined} className={`${item} ${p === cur ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{p}</Link>}</li>
        ))}
        <li>{cur < pages ? <Link href={href(cur + 1)} className={`${item} border-line bg-white`} aria-label="Next page">›</Link> : <span className={`${item} border-line bg-white opacity-40`} aria-hidden>›</span>}</li>
      </ul>
    </nav>
  );
}
