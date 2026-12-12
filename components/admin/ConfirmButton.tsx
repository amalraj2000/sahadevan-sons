"use client";
import { useTransition } from "react";

export function ConfirmButton({ action, message, children, className = "btn btn-danger" }: { action: () => Promise<unknown>; message: string; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending} onClick={() => { if (window.confirm(message)) start(async () => { await action(); }); }}>
      {pending ? "…" : children}
    </button>
  );
}

export function ActionButton({ action, children, className = "btn btn-outline" }: { action: () => Promise<unknown>; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return <button type="button" className={className} disabled={pending} onClick={() => start(async () => { await action(); })}>{children}</button>;
}
