"use client";
import { useActionState, useState } from "react";
import { createAdminAction, resetAdminPasswordAction, updateAdminAction } from "../../actions";
import { Check, Field, Message, Submit } from "@/components/admin/ui";
import type { AdminRow } from "@/lib/admins";

function Create() {
  const [s, a] = useActionState(createAdminAction, null);
  return (
    <form action={a} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="name" label="Name" state={s}><input id="name" name="name" className="input" required /></Field>
        <Field name="email" label="Email" state={s}><input id="email" name="email" type="email" className="input" required /></Field>
        <Field name="password" label="Initial password" state={s} hint="At least 10 characters with letters and numbers"><input id="password" name="password" type="password" autoComplete="new-password" className="input" required /></Field>
        <Field name="role" label="Role" state={s}><select id="role" name="role" className="input"><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select></Field>
      </div>
      <Check name="canEditSettings" label="Allow editing store settings (Admin role only)" />
      <Message state={s} /><Submit>Create admin</Submit>
    </form>
  );
}

function Reset({ id }: { id: number }) {
  const [s, a] = useActionState(resetAdminPasswordAction, null);
  return (
    <form action={a} className="mt-2 flex w-full flex-wrap items-start gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="password" type="password" autoComplete="new-password" placeholder="New password" aria-label="New password" className="input max-w-60" required />
      <Submit className="btn btn-outline min-h-11 text-xs">Reset password</Submit>
      <div className="w-full"><Message state={s} /></div>
    </form>
  );
}

function Row({ a, me }: { a: AdminRow; me: boolean }) {
  const [err, setErr] = useState<string | null>(null);
  const [reset, setReset] = useState(false);
  const run = async (c: Parameters<typeof updateAdminAction>[1]) => { const r = await updateAdminAction(a.id, c); setErr(r.error ?? null); };
  const b = "btn btn-outline btn-sm";
  return (
    <>
      <tr>
        <td className="font-semibold">{a.name}{me && <span className="text-muted"> (you)</span>}</td><td>{a.email}</td>
        <td><span className="pill pill-bad">{a.role === "super_admin" ? "Super Admin" : "Admin"}</span></td>
        <td>{a.role === "super_admin" ? "Yes" : a.canEditSettings ? "Yes" : "No"}</td>
        <td><span className={`pill ${a.isActive ? "pill-ok" : "pill-off"}`}>{a.isActive ? "Active" : "Inactive"}</span></td>
        <td className="text-xs text-muted">{new Date(a.createdAt).toLocaleDateString("en-IN")}</td>
        <td><div className="flex flex-wrap gap-1">
          <button className={b} onClick={() => run({ isActive: !a.isActive })}>{a.isActive ? "Deactivate" : "Activate"}</button>
          <button className={b} onClick={() => run({ role: a.role === "admin" ? "super_admin" : "admin" })}>{a.role === "admin" ? "Make Super Admin" : "Make Admin"}</button>
          {a.role === "admin" && <button className={b} onClick={() => run({ canEditSettings: !a.canEditSettings })}>{a.canEditSettings ? "Revoke settings" : "Grant settings"}</button>}
          <button className={b} onClick={() => setReset(!reset)}>Reset password</button>
        </div></td>
      </tr>
      {(reset || err) && <tr><td colSpan={7} className="bg-surface">{reset && <Reset id={a.id} />}{err && <p role="alert" className="text-sm font-medium text-brand-dark">{err}</p>}</td></tr>}
    </>
  );
}

export function AdminsManager({ admins, meId }: { admins: AdminRow[]; meId: number }) {
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Admin users</h1>
      <details className="card p-4"><summary className="cursor-pointer font-bold">+ Add admin</summary><div className="mt-3"><Create /></div></details>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Settings access</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
        <tbody>{admins.map((a) => <Row key={a.id} a={a} me={a.id === meId} />)}</tbody>
      </table></div>
    </div>
  );
}
