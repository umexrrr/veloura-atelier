import { getDb, plainRow, plainRows } from "./sqlite";
import type {
  Appointment,
  AuditLog,
  AutomationLog,
  BusinessSettings,
  CustomerMembership,
  CustomerProfile,
  Enquiry,
  Expense,
  GalleryItem,
  InventoryProduct,
  Invoice,
  InvoiceItem,
  LoyaltyTransaction,
  MembershipPlan,
  Offer,
  PaymentEntry,
  Review,
  Service,
  ServiceCategory,
  StaffCommission,
  StaffMember,
  StockTransaction,
  WhatsAppTemplate,
} from "./types";

export function getBusinessSettings(): BusinessSettings {
  const db = getDb();
  const rows = plainRows<{ key: string; value: string }>(
    db.prepare("SELECT key, value FROM business_settings").all()
  );
  const out: BusinessSettings = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export function getServiceCategories(onlyActive = true): ServiceCategory[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM service_categories WHERE is_active = 1 ORDER BY sort_order ASC"
    : "SELECT * FROM service_categories ORDER BY sort_order ASC";
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: String(r.description),
    sortOrder: Number(r.sort_order),
    isActive: Boolean(r.is_active),
  }));
}

export function getServices(onlyActive = true): Service[] {
  const db = getDb();
  const sql = `
    SELECT s.*, c.name AS category_name
    FROM services s
    JOIN service_categories c ON c.id = s.category_id
    ${onlyActive ? "WHERE s.is_active = 1 AND c.is_active = 1" : ""}
    ORDER BY c.sort_order ASC, s.is_featured DESC, s.name ASC
  `;
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    categoryId: String(r.category_id),
    categoryName: String(r.category_name),
    name: String(r.name),
    description: String(r.description),
    imageUrl: String(r.image_url),
    price: Number(r.price),
    discountedPrice: r.discounted_price !== null ? Number(r.discounted_price) : null,
    durationMins: Number(r.duration_mins),
    packageTag: r.package_tag ? String(r.package_tag) : null,
    isFeatured: Boolean(r.is_featured),
    isActive: Boolean(r.is_active),
  }));
}

export function getStaff(onlyActive = true): StaffMember[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM staff WHERE is_active = 1 ORDER BY is_featured DESC, experience_years DESC"
    : "SELECT * FROM staff ORDER BY is_active DESC, is_featured DESC, experience_years DESC";
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    designation: String(r.designation),
    experienceYears: Number(r.experience_years),
    specialization: String(r.specialization),
    bio: String(r.bio),
    skills: JSON.parse(String(r.skills_json || "[]")),
    achievements: JSON.parse(String(r.achievements_json || "[]")),
    certifications: JSON.parse(String(r.certifications_json || "[]")),
    training: String(r.training || ""),
    photoUrl: String(r.photo_url),
    rating: Number(r.rating),
    commissionPercent: Number(r.commission_percent),
    weeklyHoliday: String(r.weekly_holiday),
    workStart: String(r.work_start),
    workEnd: String(r.work_end),
    isActive: Boolean(r.is_active),
    isFeatured: Boolean(r.is_featured),
  }));
}

export function getStaffById(id: string): StaffMember | null {
  const all = getStaff(false);
  return all.find((s) => s.id === id) ?? null;
}

export function getAppointments(filters?: {
  customerId?: string;
  phone?: string;
  bookingCode?: string;
  date?: string;
  status?: string;
}): Appointment[] {
  const db = getDb();
  const servicesMap = new Map(getServices(false).map((s) => [s.id, s.name]));
  const rows = plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT a.*, s.name AS staff_name
         FROM appointments a
         LEFT JOIN staff s ON s.id = a.staff_id
         ORDER BY a.date DESC, a.time_slot DESC, a.created_at DESC`
      )
      .all()
  );

  let mapped: Appointment[] = rows.map((r) => {
    const serviceIds = JSON.parse(String(r.service_ids_json || "[]")) as string[];
    return {
      id: String(r.id),
      bookingCode: String(r.booking_code),
      customerId: r.customer_id ? String(r.customer_id) : null,
      customerName: String(r.customer_name),
      customerPhone: String(r.customer_phone),
      customerEmail: r.customer_email ? String(r.customer_email) : null,
      staffId: String(r.staff_id),
      staffName: r.staff_name ? String(r.staff_name) : "Assigned Stylist",
      serviceIds,
      serviceNames: serviceIds.map((id) => servicesMap.get(id) || "Salon Service"),
      date: String(r.date),
      timeSlot: String(r.time_slot),
      durationMins: Number(r.duration_mins),
      totalAmount: Number(r.total_amount),
      advancePaid: Number(r.advance_paid),
      paymentMode: String(r.payment_mode),
      razorpayPaymentId: r.razorpay_payment_id ? String(r.razorpay_payment_id) : null,
      status: r.status as Appointment["status"],
      specialRequests: r.special_requests ? String(r.special_requests) : null,
      offerCode: r.offer_code ? String(r.offer_code) : null,
      createdAt: String(r.created_at),
    };
  });

  if (filters?.customerId) {
    mapped = mapped.filter(
      (a) => a.customerId === filters.customerId || a.customerPhone === filters.phone
    );
  }
  if (filters?.bookingCode) {
    const q = filters.bookingCode.trim().toLowerCase();
    mapped = mapped.filter(
      (a) =>
        a.bookingCode.toLowerCase().includes(q) ||
        a.customerPhone.includes(q.replace(/\D/g, ""))
    );
  }
  if (filters?.date) {
    mapped = mapped.filter((a) => a.date === filters.date);
  }
  if (filters?.status && filters.status !== "all") {
    mapped = mapped.filter((a) => a.status === filters.status);
  }
  return mapped;
}

export function getMembershipPlans(onlyActive = true): MembershipPlan[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY price ASC"
    : "SELECT * FROM membership_plans ORDER BY price ASC";
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    tier: r.tier as MembershipPlan["tier"],
    price: Number(r.price),
    discountPercent: Number(r.discount_percent),
    durationDays: Number(r.duration_days),
    pointsMultiplier: Number(r.points_multiplier),
    benefits: JSON.parse(String(r.benefits_json || "[]")),
    isActive: Boolean(r.is_active),
  }));
}

export function getCustomerMemberships(customerId?: string): CustomerMembership[] {
  const db = getDb();
  const rows = plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT cm.*, cp.full_name AS customer_name, mp.name AS plan_name, mp.tier, mp.discount_percent
         FROM customer_memberships cm
         JOIN customer_profiles cp ON cp.id = cm.customer_id
         JOIN membership_plans mp ON mp.id = cm.plan_id
         ${customerId ? "WHERE cm.customer_id = ?" : ""}
         ORDER BY cm.created_at DESC`
      )
      .all(...(customerId ? [customerId] : []))
  );
  return rows.map((r) => ({
    id: String(r.id),
    customerId: String(r.customer_id),
    customerName: String(r.customer_name),
    planId: String(r.plan_id),
    planName: String(r.plan_name),
    tier: r.tier as CustomerMembership["tier"],
    discountPercent: Number(r.discount_percent),
    startDate: String(r.start_date),
    expiryDate: String(r.expiry_date),
    status: r.status as CustomerMembership["status"],
    amountPaid: Number(r.amount_paid),
    paymentMethod: String(r.payment_method),
    createdAt: String(r.created_at),
  }));
}

export function getLoyaltyTransactions(customerId?: string): LoyaltyTransaction[] {
  const db = getDb();
  const rows = plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT lt.*, cp.full_name AS customer_name
         FROM loyalty_transactions lt
         JOIN customer_profiles cp ON cp.id = lt.customer_id
         ${customerId ? "WHERE lt.customer_id = ?" : ""}
         ORDER BY lt.created_at DESC`
      )
      .all(...(customerId ? [customerId] : []))
  );
  return rows.map((r) => ({
    id: String(r.id),
    customerId: String(r.customer_id),
    customerName: String(r.customer_name),
    points: Number(r.points),
    transactionType: r.transaction_type as LoyaltyTransaction["transactionType"],
    description: String(r.description),
    referenceId: r.reference_id ? String(r.reference_id) : null,
    createdAt: String(r.created_at),
  }));
}

export function getOffers(onlyActive = true): Offer[] {
  const db = getDb();
  const sql = onlyActive
    ? "SELECT * FROM offers WHERE is_active = 1 ORDER BY valid_until ASC"
    : "SELECT * FROM offers ORDER BY is_active DESC, valid_until ASC";
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: String(r.category),
    description: String(r.description),
    discountLabel: String(r.discount_label),
    discountPercent: Number(r.discount_percent),
    promoCode: String(r.promo_code),
    validFrom: String(r.valid_from),
    validUntil: String(r.valid_until),
    terms: String(r.terms),
    isActive: Boolean(r.is_active),
  }));
}

export function getGallery(): GalleryItem[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM gallery ORDER BY is_featured DESC, created_at DESC").all()
  ).map((r) => ({
    id: String(r.id),
    title: String(r.title),
    category: String(r.category),
    imageUrl: String(r.image_url),
    beforeImageUrl: r.before_image_url ? String(r.before_image_url) : null,
    caption: String(r.caption),
    isFeatured: Boolean(r.is_featured),
    createdAt: String(r.created_at),
  }));
}

export function getReviews(onlyApproved = true): Review[] {
  const db = getDb();
  const sql = onlyApproved
    ? "SELECT * FROM reviews WHERE status = 'Approved' ORDER BY is_featured DESC, created_at DESC"
    : "SELECT * FROM reviews ORDER BY created_at DESC";
  return plainRows<Record<string, unknown>>(db.prepare(sql).all()).map((r) => ({
    id: String(r.id),
    customerName: String(r.customer_name),
    customerEmail: r.customer_email ? String(r.customer_email) : null,
    bookingCode: r.booking_code ? String(r.booking_code) : null,
    serviceName: String(r.service_name),
    rating: Number(r.rating),
    comment: String(r.comment),
    isVerified: Boolean(r.is_verified),
    status: r.status as Review["status"],
    isFeatured: Boolean(r.is_featured),
    createdAt: String(r.created_at),
  }));
}

export function getCustomers(): CustomerProfile[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM customer_profiles ORDER BY created_at DESC").all()
  ).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    fullName: String(r.full_name),
    phone: String(r.phone),
    email: r.email ? String(r.email) : "",
    birthday: r.birthday ? String(r.birthday) : null,
    loyaltyPoints: Number(r.loyalty_points),
    favouriteStaffId: r.favourite_staff_id ? String(r.favourite_staff_id) : null,
    whatsappOptIn: Boolean(r.whatsapp_opt_in),
    emailOptIn: Boolean(r.email_opt_in),
    notes: r.notes ? String(r.notes) : null,
    createdAt: String(r.created_at),
  }));
}

export function getCustomerByUserId(userId: string): CustomerProfile | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM customer_profiles WHERE user_id = ?")
    .get(userId);
  if (!row) return null;
  const r = plainRow<Record<string, unknown>>(row);
  return {
    id: String(r.id),
    userId: String(r.user_id),
    fullName: String(r.full_name),
    phone: String(r.phone),
    email: r.email ? String(r.email) : "",
    birthday: r.birthday ? String(r.birthday) : null,
    loyaltyPoints: Number(r.loyalty_points),
    favouriteStaffId: r.favourite_staff_id ? String(r.favourite_staff_id) : null,
    whatsappOptIn: Boolean(r.whatsapp_opt_in),
    emailOptIn: Boolean(r.email_opt_in),
    notes: r.notes ? String(r.notes) : null,
    createdAt: String(r.created_at),
  };
}

export function getInventoryProducts(): InventoryProduct[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM inventory_products WHERE is_active = 1 ORDER BY stock_qty ASC, name ASC").all()
  ).map((r) => ({
    id: String(r.id),
    sku: String(r.sku),
    name: String(r.name),
    brand: String(r.brand),
    purchasePrice: Number(r.purchase_price),
    sellingPrice: Number(r.selling_price),
    stockQty: Number(r.stock_qty),
    lowStockThreshold: Number(r.low_stock_threshold),
    supplierName: String(r.supplier_name),
    supplierPhone: String(r.supplier_phone),
    isActive: Boolean(r.is_active),
  }));
}

export function getStockTransactions(): StockTransaction[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT st.*, ip.name AS product_name
         FROM stock_transactions st
         JOIN inventory_products ip ON ip.id = st.product_id
         ORDER BY st.created_at DESC LIMIT 40`
      )
      .all()
  ).map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    productName: String(r.product_name),
    changeQty: Number(r.change_qty),
    reason: String(r.reason),
    referenceId: r.reference_id ? String(r.reference_id) : null,
    createdAt: String(r.created_at),
  }));
}

export function getInvoices(customerId?: string): Invoice[] {
  const db = getDb();
  const invRows = plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT i.*, s.name AS staff_name
         FROM invoices i
         LEFT JOIN staff s ON s.id = i.staff_id
         ${customerId ? "WHERE i.customer_id = ?" : ""}
         ORDER BY i.created_at DESC`
      )
      .all(...(customerId ? [customerId] : []))
  );

  const itemStmt = db.prepare(
    `SELECT ii.*, s.name AS staff_name
     FROM invoice_items ii
     LEFT JOIN staff s ON s.id = ii.staff_id
     WHERE ii.invoice_id = ?`
  );
  const payStmt = db.prepare("SELECT * FROM payments WHERE invoice_id = ?");

  return invRows.map((r) => {
    const id = String(r.id);
    const items = plainRows<Record<string, unknown>>(itemStmt.all(id)).map(
      (it): InvoiceItem => ({
        id: String(it.id),
        itemType: it.item_type as InvoiceItem["itemType"],
        referenceId: it.reference_id ? String(it.reference_id) : null,
        staffId: it.staff_id ? String(it.staff_id) : null,
        staffName: it.staff_name ? String(it.staff_name) : undefined,
        name: String(it.name),
        quantity: Number(it.quantity),
        unitPrice: Number(it.unit_price),
        totalPrice: Number(it.total_price),
      })
    );
    const payments = plainRows<Record<string, unknown>>(payStmt.all(id)).map(
      (p): PaymentEntry => ({
        id: String(p.id),
        amount: Number(p.amount),
        method: p.method as PaymentEntry["method"],
        reference: p.reference ? String(p.reference) : undefined,
        createdAt: String(p.created_at),
      })
    );
    return {
      id,
      invoiceNumber: String(r.invoice_number),
      appointmentId: r.appointment_id ? String(r.appointment_id) : null,
      customerId: r.customer_id ? String(r.customer_id) : null,
      customerName: String(r.customer_name),
      customerPhone: String(r.customer_phone),
      staffId: r.staff_id ? String(r.staff_id) : null,
      staffName: r.staff_name ? String(r.staff_name) : undefined,
      subtotal: Number(r.subtotal),
      discountAmount: Number(r.discount_amount),
      loyaltyRedeemedAmount: Number(r.loyalty_redeemed_amount),
      taxPercent: Number(r.tax_percent),
      taxAmount: Number(r.tax_amount),
      totalAmount: Number(r.total_amount),
      paidAmount: Number(r.paid_amount),
      balanceDue: Number(r.balance_due),
      paymentStatus: r.payment_status as Invoice["paymentStatus"],
      paymentMethod: r.payment_method as Invoice["paymentMethod"],
      items,
      payments,
      createdAt: String(r.created_at),
    };
  });
}

export function getExpenses(): Expense[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC").all()
  ).map((r) => ({
    id: String(r.id),
    category: r.category as Expense["category"],
    title: String(r.title),
    amount: Number(r.amount),
    expenseDate: String(r.expense_date),
    notes: r.notes ? String(r.notes) : null,
    createdAt: String(r.created_at),
  }));
}

export function getStaffCommissions(): StaffCommission[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db
      .prepare(
        `SELECT sc.*, s.name AS staff_name, i.invoice_number
         FROM staff_commissions sc
         JOIN staff s ON s.id = sc.staff_id
         JOIN invoices i ON i.id = sc.invoice_id
         ORDER BY sc.created_at DESC`
      )
      .all()
  ).map((r) => ({
    id: String(r.id),
    staffId: String(r.staff_id),
    staffName: String(r.staff_name),
    invoiceId: String(r.invoice_id),
    invoiceNumber: String(r.invoice_number),
    serviceAmount: Number(r.service_amount),
    commissionPercent: Number(r.commission_percent),
    commissionAmount: Number(r.commission_amount),
    createdAt: String(r.created_at),
  }));
}

export function getWhatsAppTemplates(): WhatsAppTemplate[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM whatsapp_templates ORDER BY id ASC").all()
  ).map((r) => ({
    id: String(r.id),
    eventKey: String(r.event_key),
    name: String(r.name),
    templateBody: String(r.template_body),
    triggerHoursBefore:
      r.trigger_hours_before !== null ? Number(r.trigger_hours_before) : null,
    isEnabled: Boolean(r.is_enabled),
  }));
}

export function getAutomationLogs(): AutomationLog[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM automation_logs ORDER BY created_at DESC LIMIT 60").all()
  ).map((r) => ({
    id: String(r.id),
    eventKey: String(r.event_key),
    recipientPhone: String(r.recipient_phone),
    messagePreview: String(r.message_preview),
    deliveryStatus: r.delivery_status as AutomationLog["deliveryStatus"],
    providerMessageId: r.provider_message_id ? String(r.provider_message_id) : null,
    errorDetail: r.error_detail ? String(r.error_detail) : null,
    createdAt: String(r.created_at),
  }));
}

export function getEnquiries(): Enquiry[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM enquiries ORDER BY created_at DESC").all()
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    email: r.email ? String(r.email) : null,
    subject: String(r.subject),
    message: String(r.message),
    status: String(r.status),
    createdAt: String(r.created_at),
  }));
}

export function getAuditLogs(): AuditLog[] {
  const db = getDb();
  return plainRows<Record<string, unknown>>(
    db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 60").all()
  ).map((r) => ({
    id: String(r.id),
    actorEmail: String(r.actor_email),
    actorRole: String(r.actor_role),
    action: String(r.action),
    entityType: String(r.entity_type),
    entityId: r.entity_id ? String(r.entity_id) : null,
    details: r.details ? String(r.details) : null,
    createdAt: String(r.created_at),
  }));
}

export function recordAuditLog(params: {
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}) {
  const db = getDb();
  db.prepare(
    "INSERT INTO audit_logs (id, actor_email, actor_role, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    params.actorEmail,
    params.actorRole,
    params.action,
    params.entityType,
    params.entityId ?? null,
    params.details ?? null,
    new Date().toISOString()
  );
}
