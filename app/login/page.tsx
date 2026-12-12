import { redirect } from "next/navigation";
import Link from "next/link";
import { getCustomer } from "@/lib/auth/customer";
import { CustomerLoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in — Sahadevan & Sons" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = next && /^\/(?!\/)[\w\-/?=&%.]*$/.test(next) ? next : "/";
  if (await getCustomer()) redirect(safe);
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-4">
      <div className="flex items-center gap-3"><Logo className="h-12 w-12" /><div><h1 className="text-xl font-extrabold text-brand-dark">Log in or sign up</h1><p className="text-sm text-muted">with your mobile number</p></div></div>
      <div className="card p-4"><CustomerLoginForm next={safe} /></div>
      <p className="text-center text-xs text-muted">We use your number to save your addresses and orders. No password needed.</p>
      <Link href="/" className="text-center text-sm font-semibold text-brand">← Back to shop</Link>
    </main>
  );
}
