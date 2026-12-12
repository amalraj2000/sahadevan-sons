"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="text-muted">We couldn&apos;t load this page. Please check your internet connection and try again.</p>
      <button className="btn btn-primary" onClick={reset}>Try again</button>
    </main>
  );
}
