import { NextResponse } from "next/server";
import {
  getBusinessSettings,
  getGallery,
  getMembershipPlans,
  getOffers,
  getReviews,
  getServiceCategories,
  getServices,
  getStaff,
} from "@/lib/queries";
import { getRazorpayConfig } from "@/lib/razorpay";
import { getWhatsAppStatus } from "@/lib/whatsapp";

export async function GET() {
  return NextResponse.json({
    settings: getBusinessSettings(),
    categories: getServiceCategories(true),
    services: getServices(true),
    staff: getStaff(true),
    offers: getOffers(true),
    gallery: getGallery(),
    reviews: getReviews(true),
    membershipPlans: getMembershipPlans(true),
    integrations: {
      whatsappConfigured: getWhatsAppStatus().configured,
      razorpayConfigured: getRazorpayConfig().configured,
      razorpayKeyId: getRazorpayConfig().keyId || null,
    },
  });
}
