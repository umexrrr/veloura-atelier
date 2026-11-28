import { NextResponse } from "next/server";
import { getAdminSession, hasAdminPermission } from "@/lib/auth";
import { triggerWhatsAppAutomation } from "@/lib/automation";
import {
  getAutomationLogs,
  getBusinessSettings,
  getEnquiries,
  getExpenses,
  getGallery,
  getLoyaltyTransactions,
  getMembershipPlans,
  getOffers,
  getReviews,
  getWhatsAppTemplates,
  recordAuditLog,
} from "@/lib/queries";
import { getDb } from "@/lib/sqlite";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as Record<string, unknown>;
  const entity = String(body.entity || "");
  const db = getDb();
  const nowISO = new Date().toISOString();

  if (entity === "offer") {
    const id = `off-${Date.now()}`;
    db.prepare(
      "INSERT INTO offers (id, title, category, description, discount_label, discount_percent, promo_code, valid_from, valid_until, terms, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)"
    ).run(
      id,
      String(body.title || "Special Offer"),
      String(body.category || "Seasonal Discount"),
      String(body.description || ""),
      String(body.discountLabel || "15% OFF"),
      Number(body.discountPercent || 15),
      String(body.promoCode || `VLR${Date.now().toString().slice(-4)}`).toUpperCase(),
      String(body.validFrom || nowISO.slice(0, 10)),
      String(body.validUntil || nowISO.slice(0, 10)),
      String(body.terms || "Valid on prior appointment.")
    );
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Create Offer",
      entityType: "offer",
      entityId: id,
    });
    return NextResponse.json({ offers: getOffers(false) }, { status: 201 });
  }

  if (entity === "gallery") {
    const id = `gal-${Date.now()}`;
    db.prepare(
      "INSERT INTO gallery (id, title, category, image_url, before_image_url, caption, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(
      id,
      String(body.title || "Salon Transformation"),
      String(body.category || "Hair Transformations"),
      String(body.imageUrl || "/images/service-hair.jpg"),
      body.beforeImageUrl ? String(body.beforeImageUrl) : null,
      String(body.caption || ""),
      body.isFeatured ? 1 : 0,
      nowISO
    );
    return NextResponse.json({ gallery: getGallery() }, { status: 201 });
  }

  if (entity === "expense") {
    if (!hasAdminPermission(admin.role, "expenses")) {
      return NextResponse.json({ error: "Owner Admin permission required" }, { status: 403 });
    }
    const id = `exp-${Date.now()}`;
    db.prepare(
      "INSERT INTO expenses (id, category, title, amount, expense_date, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(
      id,
      String(body.category || "Other"),
      String(body.title || "Salon Expense"),
      Number(body.amount || 0),
      String(body.expenseDate || nowISO.slice(0, 10)),
      body.notes ? String(body.notes) : null,
      nowISO
    );
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Record Expense",
      entityType: "expense",
      entityId: id,
      details: `${body.title} ₹${body.amount}`,
    });
    return NextResponse.json({ expenses: getExpenses() }, { status: 201 });
  }

  if (entity === "loyalty_adjust") {
    const custId = String(body.customerId || "");
    const pts = Number(body.points || 0);
    if (!custId || !pts) {
      return NextResponse.json({ error: "Customer and points required" }, { status: 400 });
    }
    db.prepare(
      "UPDATE customer_profiles SET loyalty_points = MAX(loyalty_points + ?, 0) WHERE id = ?"
    ).run(pts, custId);
    db.prepare(
      "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'adjustment', ?, NULL, ?)"
    ).run(
      `loy-${Date.now()}`,
      custId,
      pts,
      String(body.description || "Admin Loyalty Adjustment"),
      nowISO
    );
    return NextResponse.json({ loyaltyTransactions: getLoyaltyTransactions() });
  }

  if (entity === "whatsapp_dispatch") {
    const result = await triggerWhatsAppAutomation({
      eventKey: String(body.eventKey || "special_occasion"),
      recipientPhone: String(body.phone || ""),
      vars: {
        customer_name: String(body.customerName || "Valued Guest"),
        promo_code: String(body.promoCode || "GLOW15"),
        discount: String(body.discount || "15% OFF"),
        booking_code: String(body.bookingCode || "VLR-TEST"),
        date: String(body.date || nowISO.slice(0, 10)),
        time: String(body.time || "11:00"),
        stylist_name: String(body.stylistName || "Veloura Stylist"),
        review_link: "/reviews",
      },
    });
    return NextResponse.json({
      result,
      automationLogs: getAutomationLogs(),
    });
  }

  return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as Record<string, unknown>;
  const entity = String(body.entity || "");
  const db = getDb();

  if (entity === "review") {
    db.prepare(
      "UPDATE reviews SET status = COALESCE(?, status), is_featured = COALESCE(?, is_featured) WHERE id = ?"
    ).run(
      body.status ? String(body.status) : null,
      body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : null,
      String(body.id)
    );
    return NextResponse.json({ reviews: getReviews(false) });
  }

  if (entity === "offer") {
    db.prepare(
      "UPDATE offers SET is_active = ? WHERE id = ?"
    ).run(body.isActive ? 1 : 0, String(body.id));
    return NextResponse.json({ offers: getOffers(false) });
  }

  if (entity === "membership_plan") {
    db.prepare(
      "UPDATE membership_plans SET price = ?, discount_percent = ?, duration_days = ?, is_active = ? WHERE id = ?"
    ).run(
      Number(body.price),
      Number(body.discountPercent),
      Number(body.durationDays),
      body.isActive ? 1 : 0,
      String(body.id)
    );
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Update Membership Plan",
      entityType: "membership_plan",
      entityId: String(body.id),
    });
    return NextResponse.json({ membershipPlans: getMembershipPlans(false) });
  }

  if (entity === "whatsapp_template") {
    db.prepare(
      "UPDATE whatsapp_templates SET template_body = ?, trigger_hours_before = ?, is_enabled = ? WHERE id = ?"
    ).run(
      String(body.templateBody || ""),
      body.triggerHoursBefore !== undefined && body.triggerHoursBefore !== null
        ? Number(body.triggerHoursBefore)
        : null,
      body.isEnabled ? 1 : 0,
      String(body.id)
    );
    return NextResponse.json({ whatsappTemplates: getWhatsAppTemplates() });
  }

  if (entity === "enquiry") {
    db.prepare("UPDATE enquiries SET status = ? WHERE id = ?").run(
      String(body.status || "Resolved"),
      String(body.id)
    );
    return NextResponse.json({ enquiries: getEnquiries() });
  }

  if (entity === "settings") {
    if (!hasAdminPermission(admin.role, "settings")) {
      return NextResponse.json({ error: "Owner Admin permission required" }, { status: 403 });
    }
    const entries = (body.settings || {}) as Record<string, string>;
    const upsert = db.prepare(
      "INSERT INTO business_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    );
    for (const [k, v] of Object.entries(entries)) {
      upsert.run(k, String(v));
    }
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Update Business Settings",
      entityType: "settings",
    });
    return NextResponse.json({ settings: getBusinessSettings() });
  }

  return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");
  const id = searchParams.get("id");
  if (!entity || !id) {
    return NextResponse.json({ error: "Entity and id required" }, { status: 400 });
  }

  const db = getDb();
  if (entity === "offer") {
    db.prepare("DELETE FROM offers WHERE id = ?").run(id);
    return NextResponse.json({ offers: getOffers(false) });
  }
  if (entity === "gallery") {
    db.prepare("DELETE FROM gallery WHERE id = ?").run(id);
    return NextResponse.json({ gallery: getGallery() });
  }
  if (entity === "expense") {
    if (!hasAdminPermission(admin.role, "expenses")) {
      return NextResponse.json({ error: "Owner Admin permission required" }, { status: 403 });
    }
    db.prepare("DELETE FROM expenses WHERE id = ?").run(id);
    return NextResponse.json({ expenses: getExpenses() });
  }

  return NextResponse.json({ error: "Unsupported delete target" }, { status: 400 });
}
