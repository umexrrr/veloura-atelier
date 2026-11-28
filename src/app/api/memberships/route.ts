import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import {
  getCustomerByUserId,
  getCustomerMemberships,
  getLoyaltyTransactions,
  getMembershipPlans,
} from "@/lib/queries";
import { getDb } from "@/lib/sqlite";
import { addDaysISO, getTodayISO } from "@/lib/utils";

export async function GET() {
  const plans = getMembershipPlans(true);
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ plans, memberships: [], loyaltyTransactions: [] });
  }
  const profile = getCustomerByUserId(session.userId);
  if (!profile) {
    return NextResponse.json({ plans, memberships: [], loyaltyTransactions: [] });
  }
  return NextResponse.json({
    plans,
    profile,
    memberships: getCustomerMemberships(profile.id),
    loyaltyTransactions: getLoyaltyTransactions(profile.id),
  });
}

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to your customer account first." },
      { status: 401 }
    );
  }
  const profile = getCustomerByUserId(session.userId);
  if (!profile) {
    return NextResponse.json({ error: "Customer profile missing" }, { status: 404 });
  }

  const body = (await request.json()) as {
    action?: "purchase" | "redeem";
    planId?: string;
    paymentMethod?: string;
    pointsToRedeem?: number;
  };

  const db = getDb();
  const nowISO = new Date().toISOString();

  if (body.action === "redeem") {
    const pts = Number(body.pointsToRedeem);
    if (!pts || pts <= 0 || pts > profile.loyaltyPoints) {
      return NextResponse.json(
        { error: "Insufficient or invalid loyalty points." },
        { status: 400 }
      );
    }
    db.prepare(
      "UPDATE customer_profiles SET loyalty_points = loyalty_points - ? WHERE id = ?"
    ).run(pts, profile.id);
    db.prepare(
      "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'redeem', ?, NULL, ?)"
    ).run(
      `loy-${Date.now()}`,
      profile.id,
      -pts,
      `Redeemed ${pts} points for salon credit`,
      nowISO
    );
    return NextResponse.json({
      profile: getCustomerByUserId(session.userId),
      loyaltyTransactions: getLoyaltyTransactions(profile.id),
    });
  }

  const plan = getMembershipPlans(true).find((p) => p.id === body.planId);
  if (!plan) {
    return NextResponse.json({ error: "Membership plan not found" }, { status: 404 });
  }

  const start = getTodayISO();
  const expiry = addDaysISO(start, plan.durationDays);

  db.prepare(
    "UPDATE customer_memberships SET status = 'Expired' WHERE customer_id = ? AND status = 'Active'"
  ).run(profile.id);

  db.prepare(
    "INSERT INTO customer_memberships (id, customer_id, plan_id, start_date, expiry_date, status, amount_paid, payment_method, created_at) VALUES (?, ?, ?, ?, ?, 'Active', ?, ?, ?)"
  ).run(
    `cmem-${Date.now()}`,
    profile.id,
    plan.id,
    start,
    expiry,
    plan.price,
    body.paymentMethod || "Pay at Salon",
    nowISO
  );

  // Welcome bonus points on membership activation
  const bonus = plan.tier === "Platinum" ? 300 : plan.tier === "Gold" ? 150 : 50;
  db.prepare(
    "UPDATE customer_profiles SET loyalty_points = loyalty_points + ? WHERE id = ?"
  ).run(bonus, profile.id);
  db.prepare(
    "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, ?, 'earn', ?, ?, ?)"
  ).run(
    `loy-${Date.now()}`,
    profile.id,
    bonus,
    `${plan.name} Enrollment Bonus`,
    plan.id,
    nowISO
  );

  return NextResponse.json(
    {
      memberships: getCustomerMemberships(profile.id),
      profile: getCustomerByUserId(session.userId),
    },
    { status: 201 }
  );
}
