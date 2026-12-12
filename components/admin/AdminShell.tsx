"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "../Logo";
import { logoutAction } from "@/app/admin/actions";

export type NavItem = { href: string; label: string; badge?: number };

export function AdminShell({ nav, user, children }: { nav: NavItem[]; user: { name: string; email: string; role: string }; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  // On phones tables become stacked cards; each cell needs its column heading as a label.
  useEffect(() => {
    const label = () => {
      document.querySelectorAll<HTMLTableElement>("table.tbl").forEach((t) => {
        const heads = Array.from(t.querySelectorAll("thead th")).map((h) => (h.textContent ?? "").trim());
        t.querySelectorAll("tbody tr").forEach((tr) => {
          let col = 0;
          Array.from(tr.children).forEach((td) => {
            if (td.hasAttribute("colspan")) { col += Number(td.getAttribute("colspan")); return; }
            const l = heads[col] ?? "";
            if (td.getAttribute("data-label") !== l) td.setAttribute("data-label", l);
            col++;
          });
        });
      });
    };
    label();
    const main = document.querySelector("main");
    if (!main) return;
    const mo = new MutationObserver(label);
    mo.observe(main, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [path]);
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  const current = nav.find((n) => active(n.href));
  return (
    <div className="min-h-dvh lg:flex">
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-line bg-white transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`} aria-label="Admin menu">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <Logo className="h-9 w-9" />
          <div className="leading-tight"><p className="text-sm font-extrabold text-brand-dark">Sahadevan & Sons</p><p className="text-xs text-muted">Admin</p></div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={active(n.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${active(n.href) ? "bg-brand text-white" : "text-ink hover:bg-brand-soft"}`}>
              <span className="flex-1">{n.label}</span>
              {!!n.badge && <span className={`rounded-full px-2 text-xs font-bold ${active(n.href) ? "bg-white text-brand" : "bg-brand text-white"}`}>{n.badge}</span>}
            </Link>
          ))}
        </nav>
        <Link href="/" target="_blank" className="border-t border-line px-4 py-3 text-sm text-muted">View shop ↗</Link>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-3 py-2">
          <button className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-xl lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>☰</button>
          <h2 className="flex-1 truncate text-base font-bold">{current?.label ?? "Admin"}</h2>
          <details className="relative">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xl border border-line px-2 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
              <span className="hidden max-w-32 truncate sm:inline">{user.name}</span><span aria-hidden>▾</span>
            </summary>
            <div className="absolute right-0 mt-1 w-56 rounded-xl border border-line bg-white p-2 shadow-lg">
              <p className="px-2 py-1 text-xs text-muted"><span className="block truncate font-semibold text-ink">{user.name}</span><span className="block truncate">{user.email}</span>{user.role}</p>
              <Link href="/admin/profile" className="block rounded-lg px-2 py-2 text-sm font-semibold hover:bg-surface">My profile</Link>
              <form action={logoutAction}><button className="block w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-brand-dark hover:bg-brand-soft">Log out</button></form>
            </div>
          </details>
        </header>
        <main className="mx-auto max-w-6xl p-3 pb-16 sm:p-5">{children}</main>
      </div>
    </div>
  );
}
