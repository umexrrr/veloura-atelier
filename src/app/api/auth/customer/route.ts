import { NextResponse } from "next/server";
import {
  CUSTOMER_COOKIE,
  getCustomerSession,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import {
  getAppointments,
  getCustomerByUserId,
  getCustomerMemberships,
  getInvoices,
  getLoyaltyTransactions,
} from "@/lib/queries";
import { getDb, plainRow } from "@/lib/sqlite";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const profile = getCustomerByUserId(session.userId);
  if (!profile) {
    return NextResponse.json({ user: null });
  }
  const appointments = getAppointments({
    customerId: profile.id,
    phone: profile.phone,
  });
  const memberships = getCustomerMemberships(profile.id);
  const loyaltyTransactions = getLoyaltyTransactions(profile.id);
  const invoices = getInvoices(profile.id);

  return NextResponse.json({
    user: {
      email: session.email,
      fullName: profile.fullName,
      role: session.role,
    },
    profile,
    appointments,
    memberships,
    loyaltyTransactions,
    invoices,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "login" | "register" | "logout";
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
      birthday?: string;
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(CUSTOMER_COOKIE);
      return res;
    }

    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";
    const db = getDb();

    if (body.action === "register") {
      const fullName = body.fullName?.trim();
      const phone = body.phone?.trim();
      if (!email || !password || password.length < 6 || !fullName || !phone) {
        return NextResponse.json(
          { error: "Full name, phone, email, and 6+ character password are required." },
          { status: 400 }
        );
      }

      const existing = db
        .prepare("SELECT id FROM users WHERE email = ?")
        .get(email);
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }

      const userId = `usr-${Date.now()}`;
      const custId = `cust-${Date.now()}`;
      const nowISO = new Date().toISOString();

      db.prepare(
        "INSERT INTO users (id, email, role, full_name, phone, password_hash, is_active, created_at) VALUES (?, ?, 'customer', ?, ?, ?, 1, ?)"
      ).run(userId, email, fullName, phone, hashPassword(password), nowISO);

      db.prepare(
        "INSERT INTO customer_profiles (id, user_id, full_name, phone, email, birthday, loyalty_points, whatsapp_opt_in, email_opt_in, created_at) VALUES (?, ?, ?, ?, ?, ?, 100, 1, 1, ?)"
      ).run(custId, userId, fullName, phone, email, body.birthday || null, nowISO);

      db.prepare(
        "INSERT INTO loyalty_transactions (id, customer_id, points, transaction_type, description, reference_id, created_at) VALUES (?, ?, 100, 'referral', 'Welcome Loyalty Bonus', NULL, ?)"
      ).run(`loy-${Date.now()}`, custId, nowISO);

      const token = signSessionToken({
        userId,
        email,
        fullName,
        role: "customer",
      });
      const res = NextResponse.json({ ok: true }, { status: 201 });
      res.cookies.set(CUSTOMER_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Login
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const row = db
      .prepare("SELECT * FROM users WHERE email = ? AND role = 'customer'")
      .get(email);
    if (!row) {
      return NextResponse.json(
        { error: "Invalid customer email or password." },
        { status: 401 }
      );
    }
    const user = plainRow<{
      id: string;
      email: string;
      full_name: string;
      password_hash: string;
      role: "customer";
    }>(row);

    if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid customer email or password." },
        { status: 401 }
      );
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      role: "customer",
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Authentication error" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = getCustomerByUserId(session.userId);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const body = (await request.json()) as {
    fullName?: string;
    birthday?: string | null;
    favouriteStaffId?: string | null;
    whatsappOptIn?: boolean;
    emailOptIn?: boolean;
  };

  const db = getDb();
  db.prepare(
    "UPDATE customer_profiles SET full_name = ?, birthday = ?, favourite_staff_id = ?, whatsapp_opt_in = ?, email_opt_in = ? WHERE id = ?"
  ).run(
    body.fullName?.trim() || profile.fullName,
    body.birthday !== undefined ? body.birthday : profile.birthday,
    body.favouriteStaffId !== undefined ? body.favouriteStaffId : profile.favouriteStaffId,
    body.whatsappOptIn !== undefined ? (body.whatsappOptIn ? 1 : 0) : profile.whatsappOptIn ? 1 : 0,
    body.emailOptIn !== undefined ? (body.emailOptIn ? 1 : 0) : profile.emailOptIn ? 1 : 0,
    profile.id
  );

  return NextResponse.json({ profile: getCustomerByUserId(session.userId) });
}
