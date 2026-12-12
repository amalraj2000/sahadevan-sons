import { requireAdminPage } from "@/lib/auth/session";
import { can } from "@/lib/rbac";
import { orderStats } from "@/lib/orders";
import { AdminShell, type NavItem } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Sahadevan & Sons", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdminPage();
  const stats = await orderStats();
  const nav: NavItem[] = [
    { href: "/admin", label: "Dashboard", icon: "▦" },
    { href: "/admin/orders", label: "Orders", icon: "🧾", badge: stats.newOrders },
    { href: "/admin/customers", label: "Customers", icon: "👥" },
    { href: "/admin/categories", label: "Categories", icon: "🗂" },
    { href: "/admin/products", label: "Products", icon: "📦" },
    ...(can(me, "settings:write") ? [{ href: "/admin/settings", label: "Settings", icon: "⚙" }] : []),
    ...(can(me, "admins:manage") ? [{ href: "/admin/admins", label: "Admins", icon: "🛡" }] : []),
  ];
  return <AdminShell nav={nav} user={{ name: me.name, email: me.email, role: me.role === "super_admin" ? "Super Admin" : "Admin" }}>{children}</AdminShell>;
}
