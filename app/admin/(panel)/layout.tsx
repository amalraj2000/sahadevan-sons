import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/session";
import { can } from "@/lib/rbac";
import { Logo } from "@/components/Logo";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Sahadevan & Sons", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdminPage();
  const links = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/products", label: "Products" },
    { href: "/admin/categories", label: "Categories" },
    ...(can(me, "settings:write") ? [{ href: "/admin/settings", label: "Settings" }] : []),
    ...(can(me, "admins:manage") ? [{ href: "/admin/admins", label: "Admins" }] : []),
    { href: "/admin/profile", label: "Profile" },
  ];
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-3 py-2">
          <Logo className="h-8 w-8" />
          <span className="hidden text-sm font-bold text-brand-dark sm:inline">Admin</span>
          <span className="ml-auto truncate text-xs text-muted">{me.name} · {me.role === "super_admin" ? "Super Admin" : "Admin"}</span>
          <form action={logoutAction}><button className="btn btn-outline min-h-9 px-3 text-sm">Log out</button></form>
        </div>
        <nav aria-label="Admin" className="no-scrollbar mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2">
          {links.map((l) => <Link key={l.href} href={l.href} className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-brand-soft">{l.label}</Link>)}
          <Link href="/" className="ml-auto shrink-0 rounded-lg px-3 py-2 text-sm text-muted" target="_blank">View shop ↗</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl p-3 pb-16">{children}</main>
    </div>
  );
}
