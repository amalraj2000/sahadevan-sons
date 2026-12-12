"use client";
import { useActionState } from "react";
import { changePasswordAction, logoutAction, updateProfileAction } from "../../actions";
import { Field, Message, Submit } from "@/components/admin/ui";

export function ProfileForms({ name, email, role }: { name: string; email: string; role: string }) {
  const [p, profile] = useActionState(updateProfileAction, null);
  const [w, pw] = useActionState(changePasswordAction, null);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <form action={profile} className="card space-y-3 p-4">
        <h2 className="font-bold">Details <span className="text-xs font-normal text-muted">({role === "super_admin" ? "Super Admin" : "Admin"})</span></h2>
        <Field name="name" label="Display name" state={p}><input id="name" name="name" className="input" defaultValue={name} required /></Field>
        <Field name="email" label="Email" state={p}><input id="email" name="email" type="email" className="input" defaultValue={email} required /></Field>
        <Field name="currentPassword" label="Current password (only to change email)" state={p}><input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" className="input" /></Field>
        <Message state={p} /><Submit>Save profile</Submit>
      </form>
      <form action={pw} className="card space-y-3 p-4">
        <h2 className="font-bold">Change password</h2>
        <Field name="currentPassword" label="Current password" state={w}><input id="cp" name="currentPassword" type="password" autoComplete="current-password" className="input" required /></Field>
        <Field name="newPassword" label="New password" state={w} hint="At least 10 characters with letters and numbers"><input id="newPassword" name="newPassword" type="password" autoComplete="new-password" className="input" required /></Field>
        <Field name="confirmPassword" label="Confirm new password" state={w}><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" className="input" required /></Field>
        <Message state={w} /><Submit>Change password</Submit>
      </form>
      <form action={logoutAction}><button className="btn btn-outline">Log out</button></form>
    </div>
  );
}
