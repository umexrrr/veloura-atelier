import Link from "next/link";
import { Camera, Mail, MapPin, Phone } from "lucide-react";
import type { BusinessSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings: BusinessSettings }) {
  return (
    <footer className="mt-auto border-t border-[#D8B6A7]/40 bg-[#3B2A24] text-[#F7F1E8]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3 md:col-span-1">
          <h3 className="font-display text-2xl font-semibold tracking-[0.14em] text-[#C8A77B]">
            {settings.salon_name || "VELOURA ATELIER"}
          </h3>
          <p className="text-xs leading-relaxed text-[#EFE5D8]/80">
            {settings.about_story ||
              "An intimate unisex salon house blending architectural hair artistry, clinical facials, bridal couture, and refined grooming."}
          </p>
          <a
            href={settings.instagram_url || "https://instagram.com"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[#C8A77B]/40 px-3.5 py-1.5 text-xs text-[#C8A77B] transition hover:bg-[#C8A77B]/10"
          >
            <Camera className="h-3.5 w-3.5" />
            {settings.instagram_handle || "@veloura.atelier"}
          </a>
        </div>

        <div className="space-y-2.5 text-xs text-[#EFE5D8]/85">
          <p className="font-semibold uppercase tracking-widest text-[#C8A77B]">
            Explore
          </p>
          <div className="flex flex-col gap-2">
            <Link href="/services" className="hover:text-white">
              Services &amp; Digital Menu
            </Link>
            <Link href="/book" className="hover:text-white">
              Online Appointment Booking
            </Link>
            <Link href="/memberships" className="hover:text-white">
              Memberships &amp; Loyalty
            </Link>
            <Link href="/team" className="hover:text-white">
              Our Master Stylists
            </Link>
            <Link href="/gallery" className="hover:text-white">
              Transformations Gallery
            </Link>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-[#EFE5D8]/85">
          <p className="font-semibold uppercase tracking-widest text-[#C8A77B]">
            Guest Care
          </p>
          <div className="flex flex-col gap-2">
            <Link href="/offers" className="hover:text-white">
              Special Offers &amp; Packages
            </Link>
            <Link href="/reviews" className="hover:text-white">
              Guest Testimonials
            </Link>
            <Link href="/account" className="hover:text-white">
              Customer Account &amp; Points
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact &amp; Directions
            </Link>
            <Link href="/admin/login" className="text-[#E8C8C4] hover:underline">
              Staff &amp; Admin Portal
            </Link>
          </div>
        </div>

        <div className="space-y-3 text-xs text-[#EFE5D8]/85">
          <p className="font-semibold uppercase tracking-widest text-[#C8A77B]">
            Visit Us
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8A77B]" />
            <span>{settings.address}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#C8A77B]" />
            <span>{settings.phone}</span>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#C8A77B]" />
            <span>{settings.email}</span>
          </p>
          <p className="text-[11px] text-[#D8B6A7]">
            {settings.business_hours}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-[11px] text-[#D8B6A7]/80">
        © {new Date().getFullYear()} {settings.salon_name || "VELOURA ATELIER"}. Crafted with quiet luxury.
      </div>
    </footer>
  );
}
