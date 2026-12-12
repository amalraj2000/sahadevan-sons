import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { listAddresses } from "@/lib/customers";
import { AccountForms } from "./AccountForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account — Sahadevan & Sons" };

export default async function AccountPage() {
  const me = await getCustomer();
  if (!me) redirect("/login?next=/account");
  const addresses = await listAddresses(me.id);
  return (
    <div className="mx-auto max-w-2xl px-3 pb-10">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-3 border-b border-line bg-white px-3 py-3"><Link href="/" aria-label="Back" className="flex h-10 w-10 items-center justify-center text-2xl">←</Link><h1 className="text-lg font-bold">My account</h1></header>
      <Link href="/orders" className="card mt-3 flex items-center justify-between p-4 font-semibold">My orders <span>→</span></Link>
      <AccountForms name={me.name} phone={me.phone} addresses={addresses} />
    </div>
  );
}
