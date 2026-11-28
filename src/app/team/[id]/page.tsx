import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, BadgeCheck, Calendar, Clock, Star } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getBusinessSettings, getGallery, getStaffById } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function StaffProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = getStaffById(id);
  if (!member) notFound();

  const settings = getBusinessSettings();
  const transformations = getGallery().slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/team"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#806F63] hover:text-[#3B2A24]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Team
        </Link>

        <div className="mt-6 grid gap-8 rounded-3xl border border-[#E5D9CA] bg-white p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-[#EFE5D8]">
              <Image
                src={member.photoUrl}
                alt={member.name}
                fill
                className="object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE5D8] px-3 py-1 text-xs font-semibold text-[#3B2A24]">
                <Star className="h-3.5 w-3.5 fill-[#C8A77B] text-[#C8A77B]" />
                {member.rating.toFixed(1)} Guest Rating · {member.experienceYears} Years
              </span>
              <h1 className="mt-3 font-display text-4xl font-semibold">
                {member.name}
              </h1>
              <p className="text-sm font-semibold text-[#C8A77B]">
                {member.designation} · {member.specialization}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#806F63]">
                {member.bio}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#F7F1E8] p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <Award className="h-4 w-4 text-[#C8A77B]" />
                  Awards &amp; Achievements
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#3B2A24]">
                  {member.achievements.map((a) => (
                    <li key={a}>• {a}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-[#F7F1E8] p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <BadgeCheck className="h-4 w-4 text-[#C8A77B]" />
                  Certifications &amp; Training
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#3B2A24]">
                  {member.certifications.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                  {member.training && (
                    <li className="text-[#806F63]">Training: {member.training}</li>
                  )}
                </ul>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#806F63]">
                Core Skills
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {member.skills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-full border border-[#D8B6A7] bg-[#F7F1E8] px-3 py-1 text-xs font-medium"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE5D8] pt-5">
              <div className="text-xs text-[#806F63]">
                <p className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#C8A77B]" />
                  Hours: {member.workStart} – {member.workEnd} (Off: {member.weeklyHoliday}s)
                </p>
              </div>
              <Link
                href={`/book?stylist=${member.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#3B2A24] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#F7F1E8]"
              >
                <Calendar className="h-4 w-4 text-[#C8A77B]" />
                Book with {member.name}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="font-display text-2xl font-semibold">
            Featured Transformations
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {transformations.map((g) => (
              <div
                key={g.id}
                className="overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white"
              >
                <div className="relative h-52 w-full">
                  <Image src={g.imageUrl} alt={g.title} fill className="object-cover" />
                </div>
                <div className="p-4">
                  <p className="font-display text-lg font-semibold">{g.title}</p>
                  <p className="text-xs text-[#806F63]">{g.caption}</p>
                </div>
              </div>
            ))}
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
