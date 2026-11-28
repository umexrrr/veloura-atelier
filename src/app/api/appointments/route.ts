import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { triggerWhatsAppAutomation } from "@/lib/automation";
import {
  getAppointments,
  getBusinessSettings,
  getCustomerByUserId,
  getCustomerMemberships,
  getOffers,
  getServices,
  getStaff,
  recordAuditLog,
} from "@/lib/queries";
import { getDb, plainRow } from "@/lib/sqlite";
import { getWeekdayName } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const date = searchParams.get("date") || undefined;
  const status = searchParams.get("status") || undefined;

  const admin = await getAdminSession();
  if (admin) {
    return NextResponse.json({
      appointments: getAppointments({ bookingCode: q, date, status }),
    });
  }

  if (q) {
    // Public lookup by booking code or full 10-digit phone returns masked safe summary
    const matches = getAppointments({ bookingCode: q }).map((a) => ({
      ...a,
      customerEmail: null,
      customerPhone: a.customerPhone.replace(/\d(?=\d{4})/g, "•"),
    }));
    return NextResponse.json({ appointments: matches });
  }

  const customer = await getCustomerSession();
  if (customer) {
    const profile = getCustomerByUserId(customer.userId);
    if (profile) {
      return NextResponse.json({
        appointments: getAppointments({
          customerId: profile.id,
          phone: profile.phone,
        }),
      });
    }
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      staffId?: string;
      serviceIds?: string[];
      date?: string;
      timeSlot?: string;
      specialRequests?: string;
      offerCode?: string;
      paymentMode?: string;
      advancePaid?: number;
      razorpayPaymentId?: string;
      status?: "Pending" | "Confirmed";
    };

    const customerName = body.customerName?.trim();
    const customerPhone = body.customerPhone?.trim();
    const serviceIds = Array.isArray(body.serviceIds) ? body.serviceIds : [];
    const date = body.date?.trim();
    const timeSlot = body.timeSlot?.trim();

    if (!customerName || !customerPhone || serviceIds.length === 0 || !date || !timeSlot) {
      return NextResponse.json(
        { error: "Name, mobile number, services, date, and time slot are required." },
        { status: 400 }
      );
    }
    if (customerPhone.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const db = getDb();
    const allServices = getServices(true);
    const chosenServices = allServices.filter((s) => serviceIds.includes(s.id));
    if (chosenServices.length === 0) {
      return NextResponse.json(
        { error: "Selected services are no longer active." },
        { status: 400 }
      );
    }

    const activeStaff = getStaff(true);
    const weekday = getWeekdayName(date);
    const dayExisting = getAppointments({ date }).filter(
      (a) => a.status !== "Cancelled"
    );

    let assignedStaff = activeStaff.find((s) => s.id === body.staffId);
    if (!body.staffId || body.staffId === "any") {
      assignedStaff = activeStaff.find(
        (s) =>
          s.weeklyHoliday !== weekday &&
          timeSlot >= s.workStart &&
          timeSlot < s.workEnd &&
          !dayExisting.some((a) => a.staffId === s.id && a.timeSlot === timeSlot)
      );
      if (!assignedStaff) {
        return NextResponse.json(
          { error: "No staff available for that date and time slot." },
          { status: 409 }
        );
      }
    } else {
      if (!assignedStaff) {
        return NextResponse.json({ error: "Selected staff not found." }, { status: 400 });
      }
      if (assignedStaff.weeklyHoliday === weekday) {
        return NextResponse.json(
          { error: `${assignedStaff.name} is on weekly off on ${weekday}s.` },
          { status: 409 }
        );
      }
      const conflict = dayExisting.some(
        (a) => a.staffId === assignedStaff!.id && a.timeSlot === timeSlot
      );
      if (conflict) {
        return NextResponse.json(
          { error: `${assignedStaff.name} is already booked at ${timeSlot} on ${date}.` },
          { status: 409 }
        );
      }
    }

    const session = await getCustomerSession();
    const customerProfile = session ? getCustomerByUserId(session.userId) : null;

    let totalAmount = chosenServices.reduce(
      (sum, s) => sum + (s.discountedPrice ?? s.price),
      0
    );
    const durationMins = chosenServices.reduce((sum, s) => sum + s.durationMins, 0);

    // Apply active membership discount if logged-in customer has active plan
    if (customerProfile) {
      const activeMem = getCustomerMemberships(customerProfile.id).find(
        (m) => m.status === "Active"
      );
      if (activeMem?.discountPercent) {
        totalAmount = Math.round(totalAmount * (1 - activeMem.discountPercent / 100));
      }
    }

    // Apply promo code if provided
    let appliedOfferCode: string | null = null;
    if (body.offerCode?.trim()) {
      const offer = getOffers(true).find(
        (o) => o.promoCode.toLowerCase() === body.offerCode!.trim().toLowerCase()
      );
      if (offer && offer.discountPercent > 0) {
        totalAmount = Math.round(totalAmount * (1 - offer.discountPercent / 100));
        appliedOfferCode = offer.promoCode;
      }
    }

    const countObj = plainRow<{ cnt: number }>(
      db.prepare("SELECT COUNT(*) AS cnt FROM appointments").get()
    );
    const bookingCode = `VLR-${1041 + countObj.cnt + 1}`;
    const id = `apt-${Date.now()}`;
    const status = body.status || (body.advancePaid ? "Confirmed" : "Pending");

    db.prepare(
      `INSERT INTO appointments
       (id, booking_code, customer_id, customer_name, customer_phone, customer_email, staff_id, service_ids_json, date, time_slot, duration_mins, total_amount, advance_paid, payment_mode, razorpay_payment_id, status, special_requests, offer_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      bookingCode,
      customerProfile?.id ?? null,
      customerName,
      customerPhone,
      body.customerEmail?.trim() || null,
      assignedStaff.id,
      JSON.stringify(chosenServices.map((s) => s.id)),
      date,
      timeSlot,
      durationMins,
      totalAmount,
      Number(body.advancePaid) || 0,
      body.paymentMode || "Pay at Salon",
      body.razorpayPaymentId || null,
      status,
      body.specialRequests?.trim() || null,
      appliedOfferCode,
      new Date().toISOString()
    );

    const whatsappResult = await triggerWhatsAppAutomation({
      eventKey: "booking_confirmation",
      recipientPhone: customerPhone,
      vars: {
        customer_name: customerName,
        booking_code: bookingCode,
        services: chosenServices.map((s) => s.name).join(", "),
        stylist_name: assignedStaff.name,
        date,
        time: timeSlot,
      },
    });

    const created = getAppointments({ bookingCode }).find((a) => a.id === id);

    return NextResponse.json(
      {
        appointment: created,
        whatsapp: whatsappResult,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid booking payload" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: "Pending" | "Confirmed" | "Completed" | "Cancelled" | "Rescheduled";
      date?: string;
      timeSlot?: string;
      staffId?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: "Appointment id is required" }, { status: 400 });
    }

    const admin = await getAdminSession();
    const customer = await getCustomerSession();
    const db = getDb();

    const existing = getAppointments().find((a) => a.id === body.id);
    if (!existing) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    if (!admin) {
      if (!customer) {
        return NextResponse.json({ error: "Sign in to manage bookings" }, { status: 401 });
      }
      const profile = getCustomerByUserId(customer.userId);
      if (
        !profile ||
        (existing.customerId !== profile.id && existing.customerPhone !== profile.phone)
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (body.status === "Cancelled") {
        const settings = getBusinessSettings();
        const policyHours = Number(settings.cancellation_policy_hours || "4");
        const aptTime = new Date(`${existing.date}T${existing.timeSlot}:00`).getTime();
        if (!Number.isNaN(aptTime) && aptTime - Date.now() < policyHours * 3600 * 1000 && aptTime > Date.now()) {
          return NextResponse.json(
            {
              error: `Cancellations are allowed up to ${policyHours} hours before your slot. Please call reception.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const nextDate = body.date || existing.date;
    const nextSlot = body.timeSlot || existing.timeSlot;
    const nextStaffId = body.staffId || existing.staffId;
    const nextStatus = body.status || existing.status;

    if (
      (body.date || body.timeSlot || body.staffId) &&
      nextStatus !== "Cancelled"
    ) {
      const conflict = getAppointments({ date: nextDate }).some(
        (a) =>
          a.id !== existing.id &&
          a.status !== "Cancelled" &&
          a.staffId === nextStaffId &&
          a.timeSlot === nextSlot
      );
      if (conflict) {
        return NextResponse.json(
          { error: "Selected time slot is unavailable for this stylist." },
          { status: 409 }
        );
      }
    }

    db.prepare(
      "UPDATE appointments SET status = ?, date = ?, time_slot = ?, staff_id = ? WHERE id = ?"
    ).run(nextStatus, nextDate, nextSlot, nextStaffId, existing.id);

    if (admin) {
      recordAuditLog({
        actorEmail: admin.email,
        actorRole: admin.role,
        action: `Appointment ${nextStatus}`,
        entityType: "appointment",
        entityId: existing.bookingCode,
        details: `${nextDate} ${nextSlot}`,
      });
    }

    // Award loyalty points & trigger follow-up if marked Completed
    if (nextStatus === "Completed" && existing.status !== "Completed") {
      if (existing.customerId) {
        const settings = getBusinessSettings();
        const ptsPer100 = Number(settings.points_per_100 || "5");
        const earned = Math.max(
          Math.floor((existing.totalAmount / 100) * ptsPer100),
          10
        );
        db.prepare(
          "UPDATE customer_profiles SET loyalty_points = loyalty_points + ? WHERE id = ?"
        ).run(earned, existing.customerId);
        db.prepare(
          "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'earn', ?, ?, ?)"
        ).run(
          `loy-${Date.now()}`,
          existing.customerId,
          earned,
          `Completed appointment ${existing.bookingCode}`,
          existing.bookingCode,
          new Date().toISOString()
        );
      }

      await triggerWhatsAppAutomation({
        eventKey: "rebooking_followup",
        recipientPhone: existing.customerPhone,
        vars: {
          customer_name: existing.customerName,
          booking_code: existing.bookingCode,
          review_link: "/reviews",
        },
      });
    }

    const updated = getAppointments().find((a) => a.id === existing.id);
    return NextResponse.json({ appointment: updated });
  } catch {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }
}
