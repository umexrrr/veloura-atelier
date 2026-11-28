"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Menu, Scissors, User, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/memberships", label: "Memberships" },
  { href: "/team", label: "Our Team" },
  { href: "/gallery", label: "Gallery" },
  { href: "/offers", label: "Offers" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({
  salonName = "VELOURA ATELIER",
  businessHours = "Mon - Sun: 10:00 AM - 8:30 PM",
}: {
  salonName?: string;
  businessHours?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5D9CA] bg-[#F7F1E8]/95 backdrop-blur-md">
      <div className="hidden border-b border-[#EADFD1] bg-[#EFE5D8] text-[11px] text-[#806F63] sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <span>{businessHours} · Indiranagar Flagship</span>
          <div className="flex items-center gap-4">
            <Link href="/offers" className="font-medium text-[#3B2A24] hover:text-[#C8A77B]">
              Seasonal Offers Active →
            </Link>
            <Link href="/account" className="hover:text-[#3B2A24]">
              Member &amp; Guest Portal
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3B2A24] text-[#C8A77B] transition-transform group-hover:scale-105">
            <Scissors className="h-4 w-4" />
          </span>
          <div>
            <span className="font-display text-xl font-semibold tracking-[0.14em] text-[#3B2A24] sm:text-2xl">
              {salonName}
            </span>
            <span className="block -mt-1 text-[9px] uppercase tracking-[0.24em] text-[#806F63]">
              Hair · Skin · Bridal · Grooming
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 text-xs font-semibold uppercase tracking-wider text-[#806F63] xl:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition-colors hover:text-[#3B2A24] ${
                  active ? "text-[#3B2A24] border-b border-[#C8A77B] pb-0.5" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B6A7] bg-white px-4 py-2 text-xs font-semibold text-[#3B2A24] transition hover:border-[#3B2A24]"
          >
            <User className="h-3.5 w-3.5 text-[#C8A77B]" />
            Account
          </Link>
          <Link
            href="/book"
            className="inline-flex items-center gap-2 rounded-full bg-[#3B2A24] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8] transition hover:bg-[#523B33]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#C8A77B]" />
            Book Now
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle navigation"
          className="rounded-xl border border-[#D8B6A7] bg-white p-2 text-[#3B2A24] xl:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E5D9CA] bg-[#F7F1E8] px-4 py-4 xl:hidden">
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-[#3B2A24]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#EADFD1] bg-white px-3 py-2.5"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-[#D8B6A7] bg-[#EFE5D8] px-3 py-2.5"
            >
              My Account
            </Link>
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#3B2A24] px-3 py-2.5 text-center text-[#F7F1E8]"
            >
              Book Appointment
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
