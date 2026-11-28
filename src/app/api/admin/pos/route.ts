import { NextResponse } from "next/server";
import { getAdminSession, hashPassword } from "@/lib/auth";
import { triggerWhatsAppAutomation } from "@/lib/automation";
import {
  getBusinessSettings,
  getInvoices,
  getStaff,
  recordAuditLog,
} from "@/lib/queries";
import { getDb, plainRow } from "@/lib/sqlite";
import type { InvoiceItem, PaymentEntry, PaymentMethod } from "@/lib/types";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await request.json()) as {
      appointmentId?: string | null;
      customerId?: string | null;
      customerName?: string;
      customerPhone?: string;
      staffId?: string | null;
      items?: InvoiceItem[];
      discountAmount?: number;
      loyaltyPointsToRedeem?: number;
      taxPercent?: number;
      payments?: PaymentEntry[];
      paymentMethod?: PaymentMethod;
      registerWalkinCustomer?: boolean;
    };

    const customerName = body.customerName?.trim();
    const customerPhone = body.customerPhone?.trim();
    const items = Array.isArray(body.items) ? body.items.filter((i) => i.quantity > 0) : [];

    if (!customerName || !customerPhone || items.length === 0) {
      return NextResponse.json(
        { error: "Customer details and at least one bill item are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const settings = getBusinessSettings();
    const nowISO = new Date().toISOString();

    let customerId = body.customerId || null;
    if (!customerId && body.registerWalkinCustomer) {
      const existingCust = db
        .prepare("SELECT id FROM customer_profiles WHERE phone = ?")
        .get(customerPhone);
      if (existingCust) {
        customerId = plainRow<{ id: string }>(existingCust).id;
      } else {
        const uid = `usr-${Date.now()}`;
        const cid = `cust-${Date.now()}`;
        db.prepare(
          "INSERT INTO users (id, email, role, full_name, phone, password_hash, is_active, created_at) VALUES (?, ?, 'customer', ?, ?, ?, 1, ?)"
        ).run(
          uid,
          `${customerPhone.replace(/\D/g, "")}@guest.veloura.in`,
          customerName,
          customerPhone,
          hashPassword("Guest@2026"),
          nowISO
        );
        db.prepare(
          "INSERT INTO customer_profiles (id, user_id, full_name, phone, loyalty_points, whatsapp_opt_in, email_opt_in, created_at) VALUES (?, ?, ?, ?, 0, 1, 1, ?)"
        ).run(cid, uid, customerName, customerPhone, nowISO);
        customerId = cid;
      }
    }

    const subtotal = items.reduce(
      (sum, it) => sum + Number(it.unitPrice) * Number(it.quantity),
      0
    );
    const discountAmount = Math.max(Number(body.discountAmount) || 0, 0);
    const pointVal = Number(settings.point_value_inr || "1");
    const redeemPts = Math.max(Number(body.loyaltyPointsToRedeem) || 0, 0);
    const loyaltyRedeemedAmount = redeemPts * pointVal;

    const taxable = Math.max(subtotal - discountAmount - loyaltyRedeemedAmount, 0);
    const gstEnabled = settings.gst_enabled !== "false";
    const taxPercent =
      body.taxPercent !== undefined
        ? Number(body.taxPercent)
        : gstEnabled
        ? Number(settings.gst_percent || "18")
        : 0;
    const taxAmount = Math.round((taxable * taxPercent) / 100);
    const totalAmount = Math.round(taxable + taxAmount);

    const payments = Array.isArray(body.payments)
      ? body.payments.filter((p) => Number(p.amount) > 0)
      : [];
    const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const balanceDue = Math.max(totalAmount - paidAmount, 0);
    const paymentStatus =
      paidAmount === 0 ? "Pending" : balanceDue > 0 ? "Partial" : "Paid";
    const paymentMethod: PaymentMethod =
      payments.length > 1
        ? "Split"
        : (payments[0]?.method as PaymentMethod) || body.paymentMethod || "UPI";

    const countRow = plainRow<{ cnt: number }>(
      db.prepare("SELECT COUNT(*) AS cnt FROM invoices").get()
    );
    const invoiceNumber = `INV-2026-${101 + countRow.cnt}`;
    const invoiceId = `inv-${Date.now()}`;

    const staffMap = new Map(getStaff(false).map((s) => [s.id, s]));

    db.exec("BEGIN");
    try {
      db.prepare(
        `INSERT INTO invoices
         (id, invoice_number, appointment_id, customer_id, customer_name, customer_phone, staff_id, subtotal, discount_amount, loyalty_redeemed_amount, tax_percent, tax_amount, total_amount, paid_amount, balance_due, payment_status, payment_method, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        invoiceId,
        invoiceNumber,
        body.appointmentId || null,
        customerId,
        customerName,
        customerPhone,
        body.staffId || null,
        subtotal,
        discountAmount,
        loyaltyRedeemedAmount,
        taxPercent,
        taxAmount,
        totalAmount,
        paidAmount,
        balanceDue,
        paymentStatus,
        paymentMethod,
        nowISO
      );

      const insItem = db.prepare(
        "INSERT INTO invoice_items (id, invoice_id, item_type, reference_id, staff_id, name, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      );
      const insComm = db.prepare(
        "INSERT INTO staff_commissions (id, staff_id, invoice_id, service_amount, commission_percent, commission_amount, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      );

      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        const lineTotal = Number(it.unitPrice) * Number(it.quantity);
        const itemStaffId = it.staffId || body.staffId || null;

        insItem.run(
          `ii-${Date.now()}-${idx}`,
          invoiceId,
          it.itemType,
          it.referenceId || null,
          itemStaffId,
          it.name,
          Number(it.quantity),
          Number(it.unitPrice),
          lineTotal
        );

        // Automatic inventory deduction for retail products
        if (it.itemType === "product" && it.referenceId) {
          db.prepare(
            "UPDATE inventory_products SET stock_qty = MAX(stock_qty - ?, 0) WHERE id = ?"
          ).run(Number(it.quantity), it.referenceId);
          db.prepare(
            "INSERT INTO stock_transactions (id, product_id, change_qty, reason, reference_id, created_at) VALUES (?, ?, ?, 'POS Retail Sale', ?, ?)"
          ).run(
            `stk-${Date.now()}-${idx}`,
            it.referenceId,
            -Number(it.quantity),
            invoiceNumber,
            nowISO
          );
        }

        // Staff commission calculation for services
        if (it.itemType === "service" && itemStaffId) {
          const st = staffMap.get(itemStaffId);
          if (st) {
            const commAmt = Math.round((lineTotal * st.commissionPercent) / 100);
            insComm.run(
              `com-${Date.now()}-${idx}`,
              st.id,
              invoiceId,
              lineTotal,
              st.commissionPercent,
              commAmt,
              nowISO
            );
          }
        }
      }

      const insPay = db.prepare(
        "INSERT INTO payments (id, invoice_id, amount, method, reference, created_at) VALUES (?, ?, ?, ?, ?, ?)"
      );
      for (let i = 0; i < payments.length; i++) {
        const p = payments[i];
        insPay.run(
          `pay-${Date.now()}-${i}`,
          invoiceId,
          Number(p.amount),
          p.method,
          p.reference || null,
          nowISO
        );
      }

      if (body.appointmentId) {
        db.prepare(
          "UPDATE appointments SET status = 'Completed' WHERE id = ?"
        ).run(body.appointmentId);
      }

      if (customerId) {
        if (redeemPts > 0) {
          db.prepare(
            "UPDATE customer_profiles SET loyalty_points = MAX(loyalty_points - ?, 0) WHERE id = ?"
          ).run(redeemPts, customerId);
          db.prepare(
            "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'redeem', ?, ?, ?)"
          ).run(
            `loy-red-${Date.now()}`,
            customerId,
            -redeemPts,
            `Redeemed on ${invoiceNumber}`,
            invoiceNumber,
            nowISO
          );
        }

        const ptsPer100 = Number(settings.points_per_100 || "5");
        const earned = Math.floor((paidAmount / 100) * ptsPer100);
        if (earned > 0) {
          db.prepare(
            "UPDATE customer_profiles SET loyalty_points = loyalty_points + ? WHERE id = ?"
          ).run(earned, customerId);
          db.prepare(
            "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'earn', ?, ?, ?)"
          ).run(
            `loy-earn-${Date.now()}`,
            customerId,
            earned,
            `Earned from ${invoiceNumber}`,
            invoiceNumber,
            nowISO
          );
        }
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Generate POS Invoice",
      entityType: "invoice",
      entityId: invoiceNumber,
      details: `Total ₹${totalAmount}, Paid ₹${paidAmount} (${paymentStatus})`,
    });

    if (body.appointmentId) {
      await triggerWhatsAppAutomation({
        eventKey: "rebooking_followup",
        recipientPhone: customerPhone,
        vars: {
          customer_name: customerName,
          review_link: "/reviews",
        },
      });
    }

    const invoice = getInvoices().find((i) => i.id === invoiceId);
    return NextResponse.json({ invoice }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    invoiceId?: string;
    action?: "add_payment" | "refund";
    amount?: number;
    method?: "Cash" | "UPI" | "Card" | "Online";
    reference?: string;
  };

  if (!body.invoiceId) {
    return NextResponse.json({ error: "Invoice id required" }, { status: 400 });
  }

  const existing = getInvoices().find((i) => i.id === body.invoiceId);
  if (!existing) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const db = getDb();
  const nowISO = new Date().toISOString();

  if (body.action === "refund") {
    db.prepare(
      "UPDATE invoices SET payment_status = 'Refunded', balance_due = 0 WHERE id = ?"
    ).run(existing.id);
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Refund Invoice",
      entityType: "invoice",
      entityId: existing.invoiceNumber,
    });
    return NextResponse.json({
      invoice: getInvoices().find((i) => i.id === existing.id),
    });
  }

  const addAmt = Number(body.amount);
  if (!addAmt || addAmt <= 0) {
    return NextResponse.json({ error: "Valid payment amount required" }, { status: 400 });
  }

  const newPaid = existing.paidAmount + addAmt;
  const newBalance = Math.max(existing.totalAmount - newPaid, 0);
  const newStatus = newBalance === 0 ? "Paid" : "Partial";

  db.prepare(
    "INSERT INTO payments (id, invoice_id, amount, method, reference, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(
    `pay-${Date.now()}`,
    existing.id,
    addAmt,
    body.method || "UPI",
    body.reference || null,
    nowISO
  );

  db.prepare(
    "UPDATE invoices SET paid_amount = ?, balance_due = ?, payment_status = ? WHERE id = ?"
  ).run(newPaid, newBalance, newStatus, existing.id);

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Collect Balance Payment",
    entityType: "invoice",
    entityId: existing.invoiceNumber,
    details: `Collected ₹${addAmt} via ${body.method || "UPI"}`,
  });

  return NextResponse.json({
    invoice: getInvoices().find((i) => i.id === existing.id),
  });
}
