"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { loginCustomerAction } from "@/app/customer-actions";

function Btn() {
  const { pending } = useFormStatus();
  return <button className="btn btn-primary h-12 w-full text-base" disabled={pending}>{pending ? "Please wait…" : "Continue"}</button>;
}

export function CustomerLoginForm({ next = "/", compact = false }: { next?: string; compact?: boolean }) {
  const [state, action] = useActionState(loginCustomerAction, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="phone">Mobile number</label>
        <div className="flex gap-2">
          <span className="input flex w-16 items-center justify-center bg-surface font-semibold">+91</span>
          <input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={13} required placeholder="10-digit number" className="input" aria-invalid={!!state?.fieldErrors?.phone} />
        </div>
      </div>
      {!compact && (
        <div>
          <label className="label" htmlFor="cname">Your name (optional)</label>
          <input id="cname" name="name" autoComplete="name" className="input" maxLength={80} />
        </div>
      )}
      {state?.error && <p role="alert" className="rounded-lg border border-[#f3b9bc] bg-brand-soft px-3 py-2 text-sm font-medium text-brand-dark">{state.error}</p>}
      <Btn />
    </form>
  );
}
