"use client";
import { useActionState, useTransition } from "react";
import { addAddressAction, deleteAddressAction, logoutCustomerAction, updateAccountAction } from "../customer-actions";
import type { Address } from "@/lib/customers";

const Msg = ({ s }: { s: { error?: string; ok?: string } | null }) => (s?.error ? <p role="alert" className="text-sm font-medium text-brand-dark">{s.error}</p> : s?.ok ? <p role="status" className="text-sm font-medium text-ok">{s.ok}</p> : null);

export function AccountForms({ name, phone, addresses }: { name: string; phone: string; addresses: Address[] }) {
  const [a, acct] = useActionState(updateAccountAction, null);
  const [b, addAddr] = useActionState(addAddressAction, null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <form action={acct} className="card mt-3 space-y-3 p-4">
        <h2 className="font-bold">Profile</h2>
        <p className="text-sm text-muted">Mobile: <strong>+91 {phone}</strong></p>
        <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" className="input" defaultValue={name} required /></div>
        <Msg s={a} /><button className="btn btn-primary">Save</button>
      </form>
      <section className="card space-y-2 p-4">
        <h2 className="font-bold">Saved addresses</h2>
        {addresses.length === 0 && <p className="text-sm text-muted">No saved addresses yet.</p>}
        {addresses.map((x) => (
          <div key={x.id} className="flex items-start justify-between gap-2 rounded-xl border border-line p-3 text-sm">
            <span><strong>{x.label}</strong><br />{x.house}, {x.street}{x.landmark ? ` (near ${x.landmark})` : ""}</span>
            <button className="btn btn-danger min-h-9 px-3 text-xs" disabled={pending} onClick={() => { if (confirm("Delete this address?")) start(async () => { await deleteAddressAction(x.id); }); }}>Delete</button>
          </div>
        ))}
        <details className="pt-2"><summary className="cursor-pointer font-semibold text-brand">+ Add address</summary>
          <form action={addAddr} className="mt-3 space-y-3">
            <select name="label" className="input" aria-label="Address type"><option>Home</option><option>Work</option><option>Other</option></select>
            <input name="house" className="input" placeholder="House name / number" required aria-label="House name or number" />
            <input name="street" className="input" placeholder="Street / locality" required aria-label="Street or locality" />
            <input name="landmark" className="input" placeholder="Landmark (optional)" aria-label="Landmark" />
            <Msg s={b} /><button className="btn btn-primary">Save address</button>
          </form>
        </details>
      </section>
      <form action={logoutCustomerAction}><button className="btn btn-outline w-full">Log out</button></form>
    </div>
  );
}
