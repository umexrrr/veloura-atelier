import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Crown,
  Camera,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import {
  getBusinessSettings,
  getGallery,
  getMembershipPlans,
  getOffers,
  getReviews,
  getServices,
  getStaff,
} from "@/lib/queries";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getBusinessSettings();
  const services = getServices(true);
  const featuredServices = services.filter((s) => s.isFeatured).slice(0, 6);
  const packages = services.filter((s) => Boolean(s.packageTag)).slice(0, 3);
  const staff = getStaff(true).filter((s) => s.isFeatured).slice(0, 4);
  const gallery = getGallery().slice(0, 4);
  const reviews = getReviews(true).filter((r) => r.isFeatured).slice(0, 3);
  const offers = getOffers(true).slice(0, 3);
  const plans = getMembershipPlans(true);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />

      {/* Hero Section */}
      <section className="border-b border-[#E5D9CA] bg-[#F7F1E8]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D8B6A7] bg-[#EFE5D8] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#806F63]">
              <Sparkles className="h-3.5 w-3.5 text-[#C8A77B]" />
              {settings.tagline || "Bespoke Hair, Clinical Skin & Grooming"}
            </span>

            <h1 className="font-display text-4xl font-medium leading-[1.06] tracking-tight text-[#3B2A24] sm:text-5xl lg:text-6xl">
              {settings.hero_headline || "Crafted Hair, Luminous Skin & Quiet Luxury."}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#806F63]">
              {settings.hero_subheadline ||
                "An intimate unisex salon house blending architectural hair artistry, clinical facials, bridal couture, and refined grooming."}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-[#3B2A24] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8] shadow-xs transition hover:bg-[#523B33]"
              >
                Book Appointment
                <ArrowRight className="h-4 w-4 text-[#C8A77B]" />
              </Link>
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-full border border-[#D8B6A7] bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#3B2A24] transition hover:border-[#3B2A24]"
              >
                Explore Services
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E5D9CA] pt-6 sm:max-w-md">
              <div>
                <p className="font-display text-2xl font-semibold">4.9★</p>
                <p className="text-xs text-[#806F63]">Verified Guest Rating</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold">9 Categories</p>
                <p className="text-xs text-[#806F63]">Hair · Skin · Bridal</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold">6 Masters</p>
                <p className="text-xs text-[#806F63]">Certified Artists</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-[#D8B6A7]/70 bg-[#EFE5D8] shadow-lg">
              <Image
                src="/images/hero-salon.jpg"
                alt="Veloura Atelier Luxury Salon Interior"
                fill
                priority
                className="object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D8B6A7]/40 bg-[#3B2A24]/90 px-4 py-3 text-xs text-[#F7F1E8] backdrop-blur-xs">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#C8A77B]" />
                  {settings.address}
                </span>
                <Link
                  href="/book"
                  className="rounded-full bg-[#E8C8C4] px-3.5 py-1 text-[11px] font-semibold text-[#3B2A24]"
                >
                  Reserve Slot
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Short Salon Intro + Why Choose Us */}
      <section className="border-b border-[#E5D9CA] bg-[#EFE5D8]/60 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
                Our Philosophy
              </p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                Designed Around Unhurried Craft
              </h2>
              <p className="text-sm leading-relaxed text-[#806F63]">
                {settings.about_story}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              {[
                {
                  icon: ShieldCheck,
                  title: "Dermatologically Tested",
                  desc: "Ammonia-free botanical pigments, Olaplex bond care, and clinical barrier serums.",
                },
                {
                  icon: Award,
                  title: "Master Educators",
                  desc: "Internationally certified directors from Vidal Sassoon, CIDESCO, and MAC Pro.",
                },
                {
                  icon: Crown,
                  title: "Loyalty & Privé Tiers",
                  desc: "Earn points on every visit and save up to 15% with Silver, Gold & Platinum.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#E5D9CA] bg-white p-5 shadow-xs"
                  >
                    <Icon className="h-5 w-5 text-[#C8A77B]" />
                    <h3 className="mt-3 font-display text-xl font-semibold">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#806F63]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
              Signature Menu
            </p>
            <h2 className="font-display text-3xl font-medium sm:text-4xl">
              Featured Services
            </h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3B2A24] hover:text-[#C8A77B]"
          >
            View All 9 Categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredServices.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-48 w-full bg-[#EFE5D8]">
                <Image
                  src={srv.imageUrl}
                  alt={srv.name}
                  fill
                  className="object-cover"
                />
                {srv.packageTag && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#3B2A24]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#C8A77B]">
                    {srv.packageTag}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
                    {srv.categoryName} · {srv.durationMins} mins
                  </span>
                  <h3 className="mt-1 font-display text-xl font-semibold">
                    {srv.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#806F63]">
                    {srv.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EFE5D8] pt-3.5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-bold text-[#3B2A24]">
                      {formatINR(srv.discountedPrice ?? srv.price)}
                    </span>
                    {srv.discountedPrice && (
                      <span className="text-xs text-[#806F63] line-through">
                        {formatINR(srv.price)}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/book?service=${srv.id}`}
                    className="rounded-full bg-[#E8C8C4]/60 px-4 py-1.5 text-xs font-semibold text-[#3B2A24] transition hover:bg-[#3B2A24] hover:text-[#F7F1E8]"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Treatment Packages + Special Offers */}
      <section className="border-y border-[#E5D9CA] bg-[#EFE5D8]/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
                Curated Suites &amp; Privileges
              </p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                Popular Packages &amp; Seasonal Offers
              </h2>
            </div>
            <Link
              href="/offers"
              className="text-xs font-semibold uppercase tracking-wider text-[#3B2A24] hover:text-[#C8A77B]"
            >
              All Offers →
            </Link>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border border-[#D8B6A7] bg-white p-6"
              >
                <div>
                  <span className="rounded-full bg-[#E8C8C4]/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#3B2A24]">
                    {pkg.packageTag}
                  </span>
                  <h3 className="mt-3 font-display text-2xl font-semibold">
                    {pkg.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#806F63]">
                    {pkg.description}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#EFE5D8] pt-4">
                  <span className="font-display text-2xl font-semibold">
                    {formatINR(pkg.discountedPrice ?? pkg.price)}
                  </span>
                  <Link
                    href={`/book?service=${pkg.id}`}
                    className="rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8]"
                  >
                    Reserve Package
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-[#D8B6A7] bg-[#FDFBF7] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
                    {offer.category}
                  </span>
                  <span className="rounded-full bg-[#3B2A24] px-2.5 py-0.5 text-[10px] font-bold text-[#C8A77B]">
                    {offer.discountLabel}
                  </span>
                </div>
                <h4 className="mt-2 font-display text-xl font-semibold">
                  {offer.title}
                </h4>
                <p className="mt-1 text-xs text-[#806F63]">{offer.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="rounded-md border border-dashed border-[#C8A77B] bg-[#F7F1E8] px-2.5 py-1 font-mono font-semibold text-[#3B2A24]">
                    {offer.promoCode}
                  </span>
                  <Link
                    href={`/book?offer=${offer.promoCode}`}
                    className="font-semibold text-[#3B2A24] hover:text-[#C8A77B]"
                  >
                    Apply &amp; Book →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Stylists */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
              Master Collective
            </p>
            <h2 className="font-display text-3xl font-medium sm:text-4xl">
              Featured Stylists &amp; Artists
            </h2>
          </div>
          <Link
            href="/team"
            className="text-xs font-semibold uppercase tracking-wider text-[#3B2A24] hover:text-[#C8A77B]"
          >
            Meet Full Team →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {staff.map((st) => (
            <div
              key={st.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-xs"
            >
              <div className="relative h-56 w-full bg-[#EFE5D8]">
                <Image
                  src={st.photoUrl}
                  alt={st.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#806F63]">
                    <span>{st.experienceYears} yrs exp</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#3B2A24]">
                      <Star className="h-3.5 w-3.5 fill-[#C8A77B] text-[#C8A77B]" />
                      {st.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold">
                    {st.name}
                  </h3>
                  <p className="text-xs font-medium text-[#C8A77B]">
                    {st.designation}
                  </p>
                  <p className="mt-2 text-xs text-[#806F63] line-clamp-2">
                    {st.specialization}
                  </p>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/team/${st.id}`}
                    className="flex-1 rounded-full border border-[#D8B6A7] py-2 text-center text-xs font-semibold text-[#3B2A24] hover:border-[#3B2A24]"
                  >
                    Profile
                  </Link>
                  <Link
                    href={`/book?stylist=${st.id}`}
                    className="flex-1 rounded-full bg-[#3B2A24] py-2 text-center text-xs font-semibold text-[#F7F1E8]"
                  >
                    Book
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Before & After + Gallery + Instagram Strip */}
      <section className="border-y border-[#E5D9CA] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
                Visual Lookbook
              </p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                Transformations &amp; Studio Gallery
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <a
                href={settings.instagram_url || "https://instagram.com"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#806F63] hover:text-[#3B2A24]"
              >
                <Camera className="h-4 w-4 text-[#C8A77B]" />
                {settings.instagram_handle}
              </a>
              <Link
                href="/gallery"
                className="text-xs font-semibold uppercase tracking-wider text-[#3B2A24] hover:text-[#C8A77B]"
              >
                Explore Gallery →
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((item) => (
              <Link
                key={item.id}
                href="/gallery"
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-[#EFE5D8]"
              >
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-[#3B2A24]/85 p-3.5 text-[#F7F1E8]">
                  <p className="text-[10px] uppercase tracking-wider text-[#C8A77B]">
                    {item.beforeImageUrl ? "Before & After Available" : item.category}
                  </p>
                  <p className="font-display text-lg font-medium">{item.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Membership Promotion + Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#D8B6A7] bg-[#3B2A24] p-8 text-[#F7F1E8] sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A77B]/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C8A77B]">
                <Crown className="h-3.5 w-3.5" /> Veloura Privé
              </span>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                Memberships &amp; Loyalty Rewards
              </h2>
              <p className="text-xs leading-relaxed text-[#EFE5D8]/80">
                Save up to 15% on every visit, unlock priority weekend booking, and
                redeem loyalty points for complimentary rituals.
              </p>
              <Link
                href="/memberships"
                className="inline-flex items-center gap-2 rounded-full bg-[#E8C8C4] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#3B2A24]"
              >
                Compare Silver, Gold &amp; Platinum <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#C8A77B]/35 bg-white/5 p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A77B]">
                    {p.tier}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold">
                    {formatINR(p.price)}
                  </p>
                  <p className="text-xs text-[#E8C8C4]">
                    {p.discountPercent}% off all visits
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-[#EFE5D8]/80">
                    <CheckCircle2 className="h-3 w-3 text-[#C8A77B]" />
                    {p.pointsMultiplier}x loyalty points
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Testimonials */}
        <div className="mt-16">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
                Guest Stories
              </p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">
                Verified Words from Our Chairs
              </h2>
            </div>
            <Link
              href="/reviews"
              className="text-xs font-semibold uppercase tracking-wider text-[#3B2A24] hover:text-[#C8A77B]"
            >
              Read &amp; Submit Reviews →
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5D9CA] bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3.5 w-3.5 fill-[#C8A77B] text-[#C8A77B]"
                        />
                      ))}
                    </div>
                    {rev.isVerified && (
                      <span className="rounded-full bg-[#EFE5D8] px-2.5 py-0.5 text-[10px] font-semibold text-[#3B2A24]">
                        Verified Visit
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#3B2A24]">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="mt-4 border-t border-[#EFE5D8] pt-3">
                  <p className="text-xs font-bold">{rev.customerName}</p>
                  <p className="text-[11px] text-[#806F63]">{rev.serviceName}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Google Maps Location Preview */}
        <div className="mt-16 grid gap-6 overflow-hidden rounded-3xl border border-[#E5D9CA] bg-white p-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
              Find the Sanctuary
            </p>
            <h2 className="font-display text-3xl font-medium">
              Indiranagar Flagship Studio
            </h2>
            <p className="text-xs leading-relaxed text-[#806F63]">
              {settings.address}
            </p>
            <p className="text-xs font-medium text-[#3B2A24]">
              {settings.business_hours} · Valet Parking Available
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-[#3B2A24] px-5 py-2.5 text-xs font-semibold text-[#F7F1E8]"
            >
              Directions &amp; Enquiry <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-64 overflow-hidden rounded-2xl border border-[#E5D9CA] lg:col-span-7">
            <iframe
              title="Veloura Atelier Google Maps Location"
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                settings.maps_query || "100 Feet Road Indiranagar Bengaluru"
              )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            />
          </div>
        </div>
      </section>

      <SiteFooter settings={settings} />
      <WhatsAppFloat
        phoneNumber={settings.whatsapp_number}
        salonName={settings.salon_name}
      />
    </div>
  );
}
