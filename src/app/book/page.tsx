import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { BookingFlowClient } from "@/components/customer/BookingFlowClient";
import { getCustomerSession } from "@/lib/auth";
import {
  getBusinessSettings,
  getCustomerByUserId,
  getCustomerMemberships,
  getOffers,
  getServices,
  getStaff,
} from "@/lib/queries";
import { getRazorpayConfig } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; stylist?: string; offer?: string }>;
}) {
  const params = await searchParams;
  const settings = getBusinessSettings();
  const services = getServices(true);
  const staff = getStaff(true);
  const offers = getOffers(true);
  const session = await getCustomerSession();

  let loggedInProfile: {
    fullName: string;
    phone: string;
    email: string;
    activeMembershipDiscount: number;
    activePlanName: string | null;
  } | null = null;

  if (session) {
    const profile = getCustomerByUserId(session.userId);
    if (profile) {
      const activeMem = getCustomerMemberships(profile.id).find(
        (m) => m.status === "Active"
      );
      loggedInProfile = {
        fullName: profile.fullName,
        phone: profile.phone,
        email: profile.email,
        activeMembershipDiscount: activeMem?.discountPercent || 0,
        activePlanName: activeMem?.planName || null,
      };
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Online Reservations
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Book Your Appointment
          </h1>
          <p className="mt-2 text-sm text-[#806F63]">
            Live stylist availability, instant booking ID, and flexible salon
            payment options.
          </p>
        </div>

        <BookingFlowClient
          services={services}
          staff={staff}
          offers={offers}
          initialServiceId={params.service}
          initialStaffId={params.stylist}
          initialOfferCode={params.offer}
          razorpayConfigured={getRazorpayConfig().configured}
          cancellationPolicyHours={settings.cancellation_policy_hours || "4"}
          loggedInProfile={loggedInProfile}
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
