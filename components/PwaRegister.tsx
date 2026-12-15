"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "ss_install_dismissed_at";
const DISMISS_DAYS = 7;

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function PwaRegister() {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    const recentlyDismissed = Date.now() - dismissedAt < DISMISS_DAYS * 86_400_000;
    if (isStandalone() || recentlyDismissed) return;

    const mobile = window.matchMedia("(max-width: 820px)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!mobile) return;

    const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isIos) {
      // iOS Safari has no install event; show Add to Home Screen instructions instead.
      setIos(true);
      timer = setTimeout(() => setOpen(true), 2500);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
      timer = setTimeout(() => setOpen(true), 2500);
    };
    const onInstalled = () => {
      setDeferred(null);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setOpen(false);
  }

  if (!open || (!deferred && !ios)) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={dismiss}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Install app"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-2xl" />
          <div className="min-w-0">
            <p className="text-base font-bold">Install Sahadevan &amp; Sons</p>
            <p className="text-sm text-gray-500">Add our store to your home screen for faster ordering.</p>
          </div>
        </div>
        {deferred ? (
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-outline flex-1" onClick={dismiss}>
              Not now
            </button>
            <button
              type="button"
              className="btn btn-primary flex-1"
              onClick={async () => {
                setOpen(false);
                await deferred.prompt();
                await deferred.userChoice;
                setDeferred(null);
              }}
            >
              Install app
            </button>
          </div>
        ) : (
          <>
            <p className="mt-4 rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
              Tap the <b>Share</b> button in Safari, then choose <b>Add to Home Screen</b>.
            </p>
            <button type="button" className="btn btn-primary mt-3 w-full" onClick={dismiss}>
              Got it
            </button>
          </>
        )}
      </div>
    </div>
  );
}
