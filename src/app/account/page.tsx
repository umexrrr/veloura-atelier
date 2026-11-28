import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { CustomerAccountClient } from "@/components/customer/CustomerAccountClient";
import { getCustomerSession } from "@/lib/auth";
import {
  getAppointments,
  getBusinessSettings,
  getCustomerByUserId,
  getCustomerMemberships,
  getInvoices,
  getLoyaltyTransactions,
  getStaff,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/login?next=/account");

  const profile = getCustomerByUserId(session.userId);
  if (!profile) redirect("/login?next=/account");

  const settings = getBusinessSettings();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <CustomerAccountClient
          initialProfile={profile}
          initialAppointments={getAppointments({
            customerId: profile.id,
            phone: profile.phone,
          })}
          initialMemberships={getCustomerMemberships(profile.id)}
          initialLoyalty={getLoyaltyTransactions(profile.id)}
          initialInvoices={getInvoices(profile.id)}
          staff={getStaff(true)}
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
