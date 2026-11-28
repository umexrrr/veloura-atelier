import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  getAdminSession,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/queries";
import { getDb, plainRow } from "@/lib/sqlite";
import type { UserRole } from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ admin: null }, { status: 401 });
  }
  return NextResponse.json({ admin: session });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "login" | "logout";
      email?: string;
      password?: string;
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(ADMIN_COOKIE);
      return res;
    }

    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";
    if (!email || !password) {
      return NextResponse.json(
        { error: "Admin email and password are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare(
        "SELECT * FROM users WHERE email = ? AND role IN ('owner_admin', 'reception_staff', 'stylist_staff') AND is_active = 1"
      )
      .get(email);

    if (!row) {
      return NextResponse.json(
        { error: "Invalid staff or admin credentials." },
        { status: 401 }
      );
    }

    const user = plainRow<{
      id: string;
      email: string;
      full_name: string;
      role: UserRole;
      password_hash: string;
    }>(row);

    if (!verifyPassword(password, user.password_hash)) {
      return NextResponse.json(
        { error: "Invalid staff or admin credentials." },
        { status: 401 }
      );
    }

    db.prepare(
      "UPDATE admin_accounts SET last_login_at = ? WHERE user_id = ?"
    ).run(new Date().toISOString(), user.id);

    recordAuditLog({
      actorEmail: user.email,
      actorRole: user.role,
      action: "Admin Sign In",
      entityType: "auth",
      entityId: user.id,
    });

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });

    const res = NextResponse.json({
      admin: {
        userId: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });
    res.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 400 });
  }
}
