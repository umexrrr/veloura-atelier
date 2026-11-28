import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { GalleryClient } from "@/components/customer/GalleryClient";
import { getBusinessSettings, getGallery } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function GalleryPage() {
  const settings = getBusinessSettings();
  const gallery = getGallery();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Portfolio &amp; Results
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Gallery &amp; Transformations
          </h1>
          <p className="mt-2 text-sm text-[#806F63]">
            Browse real hair transformations, bridal artistry, nail couture, and
            our Indiranagar studio interior.
          </p>
        </div>

        <GalleryClient
          items={gallery}
          instagramHandle={settings.instagram_handle || "@veloura.atelier"}
          instagramUrl={settings.instagram_url || "https://instagram.com"}
        />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFloat
        phoneNumber={settings.whatsapp_number}
        salonName={settings.salon_name}
      />
    </div>
  );
}
