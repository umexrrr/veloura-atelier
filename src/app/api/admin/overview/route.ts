import { NextResponse } from "next/server";
import { getAdminSession, hasAdminPermission } from "@/lib/auth";
import {
  getAppointments,
  getAuditLogs,
  getAutomationLogs,
  getBusinessSettings,
  getCustomerMemberships,
  getCustomers,
  getEnquiries,
  getExpenses,
  getGallery,
  getInventoryProducts,
  getInvoices,
  getLoyaltyTransactions,
  getMembershipPlans,
  getOffers,
  getReviews,
  getServiceCategories,
  getServices,
  getStaff,
  getStaffCommissions,
  getStockTransactions,
  getWhatsAppTemplates,
} from "@/lib/queries";
import { getWhatsAppStatus } from "@/lib/whatsapp";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isOwner = hasAdminPermission(session.role, "all");

  return NextResponse.json({
    admin: session,
    settings: getBusinessSettings(),
    appointments: getAppointments(),
    customers: getCustomers(),
    categories: getServiceCategories(false),
    services: getServices(false),
    staff: getStaff(false),
    membershipPlans: getMembershipPlans(false),
    customerMemberships: getCustomerMemberships(),
    loyaltyTransactions: getLoyaltyTransactions(),
    offers: getOffers(false),
    gallery: getGallery(),
    reviews: getReviews(false),
    invoices: getInvoices(),
    inventory: getInventoryProducts(),
    stockTransactions: getStockTransactions(),
    commissions: isOwner ? getStaffCommissions() : [],
    expenses: isOwner ? getExpenses() : [],
    whatsappTemplates: getWhatsAppTemplates(),
    automationLogs: getAutomationLogs(),
    whatsappStatus: getWhatsAppStatus(),
    enquiries: getEnquiries(),
    auditLogs: isOwner ? getAuditLogs() : [],
  });
}
