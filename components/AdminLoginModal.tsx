"use client";
import { useRef } from "react";
import { LoginForm } from "@/app/admin/login/LoginForm";
import { Logo } from "./Logo";

/** Footer link that opens the admin sign-in form in a popup. Falls back to /admin/login without JS. */
export function AdminLoginModal({ className }: { className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <a href="/admin/login" className={className} onClick={(e) => { e.preventDefault(); ref.current?.showModal(); }}>Admin login</a>
      <dialog
        ref={ref}
        aria-labelledby="admin-login-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl p-0 text-ink backdrop:bg-black/50"
        onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      >
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div className="flex-1"><h2 id="admin-login-title" className="text-lg font-extrabold text-brand-dark">Admin login</h2><p className="text-xs text-muted">Sahadevan & Sons</p></div>
            <button type="button" className="h-9 w-9 rounded-lg text-2xl text-muted" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
          </div>
          <LoginForm />
        </div>
      </dialog>
    </>
  );
}
