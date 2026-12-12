"use client";
import { useTransition } from "react";
import { TrashIcon } from "./Icons";

export function ConfirmButton({ action, message, children, className = "btn btn-danger" }: { action: () => Promise<unknown>; message: string; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending} onClick={() => { if (window.confirm(message)) start(async () => { await action(); }); }}>
      {pending ? "…" : children}
    </button>
  );
}

/** Icon-only delete button that asks for confirmation first. */
export function ConfirmDeleteIcon({ action, message, label }: { action: () => Promise<unknown>; message: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="icon-btn icon-btn-danger" aria-label={label} title={label} disabled={pending} onClick={() => { if (window.confirm(message)) start(async () => { await action(); }); }}>
      {pending ? "…" : <TrashIcon />}
    </button>
  );
}

export function ActionButton({ action, children, className = "btn btn-outline" }: { action: () => Promise<unknown>; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  return <button type="button" className={className} disabled={pending} onClick={() => start(async () => { await action(); })}>{children}</button>;
}
