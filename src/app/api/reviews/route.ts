import { NextResponse } from "next/server";
import { getAppointments, getReviews } from "@/lib/queries";
import { getDb } from "@/lib/sqlite";

export async function GET() {
  return NextResponse.json({ reviews: getReviews(true) });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerEmail?: string;
      bookingCode?: string;
      serviceName?: string;
      rating?: number;
      comment?: string;
    };

    const customerName = body.customerName?.trim();
    const serviceName = body.serviceName?.trim();
    const comment = body.comment?.trim();
    const rating = Number(body.rating);

    if (!customerName || !serviceName || !comment || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Name, service, star rating (1-5), and written review are required." },
        { status: 400 }
      );
    }

    let isVerified = 0;
    const code = body.bookingCode?.trim();
    if (code) {
      const matched = getAppointments({ bookingCode: code }).find(
        (a) => a.status === "Completed"
      );
      if (matched) isVerified = 1;
    }

    const db = getDb();
    const id = `rev-${Date.now()}`;
    db.prepare(
      "INSERT INTO reviews (id, customer_name, customer_email, booking_code, service_name, rating, comment, is_verified, status, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 0, ?)"
    ).run(
      id,
      customerName,
      body.customerEmail?.trim() || null,
      code || null,
      serviceName,
      rating,
      comment,
      isVerified,
      new Date().toISOString()
    );

    return NextResponse.json(
      {
        reviewId: id,
        isVerified: Boolean(isVerified),
        message: "Thank you! Your review has been submitted for studio verification.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }
}
