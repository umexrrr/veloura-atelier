import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { MembershipsClient } from "@/components/customer/MembershipsClient";
import { getCustomerSession } from "@/lib/auth";
import {
  getBusinessSettings,
  getCustomerByUserId,
  getCustomerMemberships,
  getLoyaltyTransactions,
  getMembershipPlans,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function MembershipsPage() {
  const settings = getBusinessSettings();
  const plans = getMembershipPlans(true);
  const session = await getCustomerSession();
  const profile = session ? getCustomerByUserId(session.userId) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F1E8] text-[#3B2A24]">
      <SiteHeader
        salonName={settings.salon_name}
        businessHours={settings.business_hours}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C8A77B]">
            Veloura Privé &amp; Rewards
          </p>
          <h1 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
            Memberships &amp; Loyalty
          </h1>
          <p className="mt-2 text-sm text-[#806F63]">
            Thoughtful privileges designed for guests who make Veloura part of
            their monthly ritual.
          </p>
        </div>

        <MembershipsClient
          plans={plans}
          isLoggedIn={Boolean(profile)}
          loyaltyPoints={profile?.loyaltyPoints || 0}
          initialMemberships={profile ? getCustomerMemberships(profile.id) : []}
          initialTransactions={profile ? getLoyaltyTransactions(profile.id) : []}
          pointsPer100={settings.points_per_100 || "5"}
          birthdayBonus={settings.birthday_bonus_points || "250"}
          referralBonus={settings.referral_bonus_points || "200"}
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
