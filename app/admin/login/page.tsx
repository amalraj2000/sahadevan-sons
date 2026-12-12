import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";
import { Logo } from "@/components/Logo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 p-4">
      <div className="flex items-center gap-3"><Logo className="h-12 w-12" /><div><h1 className="text-xl font-extrabold text-brand-dark">Sahadevan & Sons</h1><p className="text-sm text-muted">Admin sign in</p></div></div>
      <LoginForm />
    </main>
  );
}
