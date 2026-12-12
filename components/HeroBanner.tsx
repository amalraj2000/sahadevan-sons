export function HeroBanner({ storeName, area }: { storeName: string; area: string | null }) {
  return (
    <section aria-label="Welcome" className="relative mt-3 overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-dark text-white">
      <svg aria-hidden className="absolute -right-6 -top-6 h-44 w-44 opacity-15 sm:h-60 sm:w-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 4h2l2.4 11h11l2-8H6" /><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" />
      </svg>
      <div className="relative space-y-2 p-5 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-white/80">{storeName}</p>
        <h2 className="max-w-md text-2xl font-extrabold leading-tight sm:text-3xl">Your Everyday Essentials, Delivered Home.</h2>
        <p className="max-w-md text-sm text-white/90">Shop your daily groceries and household essentials from {storeName}.{area ? ` Delivering to ${area}.` : ""}</p>
        <ul className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
          <li className="rounded-full bg-white/20 px-3 py-1">Home delivery</li>
          <li className="rounded-full bg-white/20 px-3 py-1">Cash on delivery</li>
        </ul>
        <a href="#shop" className="mt-2 inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-extrabold text-brand-dark">Start shopping ↓</a>
      </div>
    </section>
  );
}
