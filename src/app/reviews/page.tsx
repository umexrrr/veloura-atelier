import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { ReviewsClient } from "@/components/customer/ReviewsClient";
import { getBusinessSettings, getReviews, getServices } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function ReviewsPage() {
  const settings = getBusinessSettings();
  const reviews = getReviews(true);
  const services = getServices(true);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Client Love
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Customer Reviews &amp; Testimonials
          </h1>
        </div>
        <ReviewsClient reviews={reviews} services={services} />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFloat
        phoneNumber={settings.whatsapp_number}
        salonName={settings.salon_name}
      />
    </div>
  );
}
