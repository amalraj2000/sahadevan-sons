"use client";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

export function Submit({ children, className = "btn btn-primary" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending}>{pending ? "Saving…" : children}</button>;
}

export function Message({ state }: { state: FormState }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="rounded-lg border border-[#f3b9bc] bg-brand-soft px-3 py-2 text-sm font-medium text-brand-dark">{state.error}</p>;
  if (state.ok) return <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-ok">{state.ok}</p>;
  return null;
}

export function Field({ name, label, state, hint, children }: { name: string; label: string; state: FormState; hint?: string; children?: React.ReactNode }) {
  const err = state?.fieldErrors?.[name];
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {children}
      {hint && !err && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {err && <p className="mt-1 text-xs font-medium text-brand-dark">{err}</p>}
    </div>
  );
}

export function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-5 w-5 accent-[#D71920]" /> {label}
    </label>
  );
}
