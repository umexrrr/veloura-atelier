import Link from "next/link";
import { Calendar, Sparkles, Tag } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getBusinessSettings, getOffers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function OffersPage() {
  const settings = getBusinessSettings();
  const offers = getOffers(true);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Seasonal Privileges
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Special Offers &amp; Packages
          </h1>
          <p className="mt-2 text-sm text-[#806F63]">
            Select any privilege below to apply its promo code automatically at
            booking checkout.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col justify-between rounded-3xl border border-[#D8B6A7] bg-white p-7 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE5D8] px-3 py-1 text-[11px] font-semibold text-[#3B2A24]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C8A77B]" />
                    {offer.category}
                  </span>
                  <span className="rounded-full bg-[#3B2A24] px-3.5 py-1 text-xs font-bold text-[#C8A77B]">
                    {offer.discountLabel}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-3xl font-semibold">
                  {offer.title}
                </h2>
                <p className="mt-2 text-sm text-[#806F63]">{offer.description}</p>

                <div className="mt-4 space-y-1.5 rounded-2xl bg-[#F7F1E8] p-4 text-xs text-[#806F63]">
                  <p className="flex items-center gap-1.5 text-[#3B2A24]">
                    <Calendar className="h-3.5 w-3.5 text-[#C8A77B]" />
                    Valid {offer.validFrom} to {offer.validUntil}
                  </p>
                  <p>Terms: {offer.terms}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE5D8] pt-4">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#C8A77B] bg-[#F7F1E8] px-3 py-1.5 font-mono text-xs font-bold">
                  <Tag className="h-3.5 w-3.5 text-[#C8A77B]" />
                  {offer.promoCode}
                </span>
                <Link
                  href={`/book?offer=${offer.promoCode}`}
                  className="rounded-full bg-[#3B2A24] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8]"
                >
                  Book Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFloat
        phoneNumber={settings.whatsapp_number}
        salonName={settings.salon_name}
      />
    </div>
  );
}
