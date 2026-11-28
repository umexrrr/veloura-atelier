import Image from "next/image";
import Link from "next/link";
import { Award, Star } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getBusinessSettings, getStaff } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function TeamPage() {
  const settings = getBusinessSettings();
  const staff = getStaff(true);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Master Collective
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Our Team &amp; Stylist Profiles
          </h1>
          <p className="mt-2 text-sm text-[#806F63]">
            Internationally trained directors, colour scientists, aestheticians,
            and bridal specialists.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {staff.map((st) => (
            <div
              key={st.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-[#E5D9CA] bg-white shadow-xs"
            >
              <div className="relative h-64 w-full bg-[#EFE5D8]">
                <Image
                  src={st.photoUrl}
                  alt={st.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#806F63]">
                    <span className="inline-flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-[#C8A77B]" />
                      {st.experienceYears} years experience
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#3B2A24]">
                      <Star className="h-3.5 w-3.5 fill-[#C8A77B] text-[#C8A77B]" />
                      {st.rating.toFixed(1)}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-semibold">
                    {st.name}
                  </h2>
                  <p className="text-xs font-semibold text-[#C8A77B]">
                    {st.designation}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#806F63]">
                    {st.bio}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {st.skills.slice(0, 4).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-[#F7F1E8] px-2.5 py-0.5 text-[11px] font-medium text-[#3B2A24]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex gap-2.5 border-t border-[#EFE5D8] pt-4">
                  <Link
                    href={`/team/${st.id}`}
                    className="flex-1 rounded-full border border-[#D8B6A7] py-2.5 text-center text-xs font-semibold text-[#3B2A24] hover:border-[#3B2A24]"
                  >
                    View Achievements
                  </Link>
                  <Link
                    href={`/book?stylist=${st.id}`}
                    className="flex-1 rounded-full bg-[#3B2A24] py-2.5 text-center text-xs font-semibold text-[#F7F1E8]"
                  >
                    Book with {st.name.split(" ")[0]}
                  </Link>
                </div>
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
