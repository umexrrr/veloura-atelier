import { Camera, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { ContactFormClient } from "@/components/customer/ContactFormClient";
import { getBusinessSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  const settings = getBusinessSettings();
  const waHref = `https://wa.me/${(settings.whatsapp_number || "919876501234").replace(
    /\D/g,
    ""
  )}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Visit &amp; Concierge
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Contact &amp; Location
          </h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-4 rounded-3xl border border-[#E5D9CA] bg-white p-7 text-xs">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-[#C8A77B]" />
                <div>
                  <p className="font-bold">Studio Address</p>
                  <p className="mt-0.5 text-[#806F63]">{settings.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-[#C8A77B]" />
                <div>
                  <p className="font-bold">Business Hours</p>
                  <p className="mt-0.5 text-[#806F63]">{settings.business_hours}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-[#C8A77B]" />
                <div>
                  <p className="font-bold">Phone</p>
                  <p className="mt-0.5 text-[#806F63]">{settings.phone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-[#C8A77B]" />
                <div>
                  <p className="font-bold">Email</p>
                  <p className="mt-0.5 text-[#806F63]">{settings.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8]"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#E8C8C4]" />
                  WhatsApp Us
                </a>
                <a
                  href={settings.instagram_url || "https://instagram.com"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B6A7] px-4 py-2 text-xs font-semibold"
                >
                  <Camera className="h-3.5 w-3.5 text-[#C8A77B]" />
                  {settings.instagram_handle}
                </a>
              </div>
            </div>

            <div className="h-64 overflow-hidden rounded-3xl border border-[#E5D9CA] bg-white">
              <iframe
                title="Veloura Location Map"
                className="h-full w-full border-0"
                loading="lazy"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(
                  settings.maps_query || "100 Feet Road Indiranagar Bengaluru"
                )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactFormClient />
          </div>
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
