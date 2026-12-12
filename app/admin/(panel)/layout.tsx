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
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/orders", label: "Orders", badge: stats.newOrders },
    { href: "/admin/customers", label: "Customers" },
    { href: "/admin/categories", label: "Categories" },
    { href: "/admin/products", label: "Products" },
    ...(can(me, "settings:write") ? [{ href: "/admin/settings", label: "Settings" }] : []),
    ...(can(me, "admins:manage") ? [{ href: "/admin/admins", label: "Admins" }] : []),
  ];
  return <AdminShell nav={nav} user={{ name: me.name, email: me.email, role: me.role === "super_admin" ? "Super Admin" : "Admin" }}>{children}</AdminShell>;
}
