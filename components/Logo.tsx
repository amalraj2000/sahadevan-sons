export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="Sahadevan & Sons logo">
      <rect width="40" height="40" rx="10" fill="#D71920" />
      <path d="M9 12h3l2.2 11h13l2.3-8H15" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16.5" cy="28" r="2" fill="#fff" />
      <circle cx="26" cy="28" r="2" fill="#fff" />
    </svg>
  );
}
