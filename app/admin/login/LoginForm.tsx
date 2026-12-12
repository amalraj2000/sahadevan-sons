"use client";
import { useActionState } from "react";
import { loginAction } from "../actions";
import { Message, Submit } from "@/components/admin/ui";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="card space-y-3 p-4">
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="input" /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className="input" /></div>
      <Message state={state} />
      <Submit className="btn btn-primary w-full">Sign in</Submit>
    </form>
  );
}
