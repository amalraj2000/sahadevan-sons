import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/session";
import { listCustomers } from "@/lib/customers";
import { settingsRepo } from "@/lib/products";
import { formatPaise } from "@/lib/money";

export default async function CustomersAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdminPage("orders:manage");
  const sp = await searchParams;
  const [rows, s] = await Promise.all([listCustomers(sp.q?.trim() || undefined), settingsRepo.getSettings()]);
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Customers</h1>
      <form action="/admin/customers" className="card flex gap-2 p-3"><input name="q" defaultValue={sp.q} placeholder="Search name or phone" aria-label="Search customers" className="input" /><button className="btn btn-outline">Search</button></form>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Name</th><th>Phone</th><th className="num">Orders</th><th className="num">Total spent</th><th>Joined</th><th>Last login</th><th></th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={7} className="text-center text-muted">No customers yet.</td></tr>}
          {rows.map((c) => (
            <tr key={c.id}><td className="font-semibold">{c.name || <span className="text-muted">—</span>}</td><td>{c.phone}</td><td className="num">{c.orderCount}</td><td className="num">{formatPaise(c.totalSpentPaise, s.currencySymbol)}</td>
              <td className="text-xs text-muted">{new Date(c.createdAt).toLocaleDateString("en-IN")}</td><td className="text-xs text-muted">{c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleString("en-IN") : "—"}</td>
              <td>{c.orderCount > 0 && <Link href={`/admin/orders?customer=${c.id}`} className="btn btn-outline btn-sm">Orders</Link>}</td></tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
