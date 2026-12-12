import Link from "next/link";
import { Logo } from "./Logo";
import { AdminLoginModal } from "./AdminLoginModal";

export function StoreFooter({ name, address, phone, area, hours }: { name: string; address: string | null; phone: string | null; area: string | null; hours?: string | null }) {
  const maps = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}` : null;
  const links = [{ href: "/", label: "Home" }, { href: "/checkout", label: "My cart" }, { href: "/orders", label: "My orders" }, { href: "/account", label: "My account" }];
  return (
    <footer className="mt-10 bg-brand-dark text-white" aria-label="Shop details">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2"><Logo className="h-9 w-9" /><span className="text-lg font-extrabold">{name}</span></div>
          <p className="text-sm text-white/80">Your everyday essentials, delivered home.</p>
        </div>
        <div className="space-y-1 text-sm">
          <h2 className="font-bold">Visit us</h2>
          {address && <p className="text-white/80">{address}</p>}
          {area && <p className="text-white/80">Delivery area: {area}</p>}
          {hours && <p className="text-white/80">Hours: {hours}</p>}
          <div className="flex flex-wrap gap-2 pt-2">
            {phone && <Link href={`tel:${phone}`} className="rounded-lg border border-white/40 px-3 py-1.5 text-xs font-semibold">Call {phone}</Link>}
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/40 px-3 py-1.5 text-xs font-semibold">Open in Maps</a>}
          </div>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <h2 className="mb-1 font-bold">Quick links</h2>
          <ul className="space-y-1">{links.map((l) => <li key={l.href}><Link href={l.href} className="text-white/80 hover:text-white">{l.label}</Link></li>)}
            <li><AdminLoginModal className="text-white/80 hover:text-white" /></li></ul>
        </nav>
      </div>
      <p className="border-t border-white/20 px-4 py-3 text-center text-xs text-white/70">© {new Date().getFullYear()} {name}</p>
    </footer>
  );
}
