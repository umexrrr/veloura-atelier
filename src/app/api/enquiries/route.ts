import { NextResponse } from "next/server";
import { getDb } from "@/lib/sqlite";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    if (!body.name?.trim() || !body.phone?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "Name, phone number, and message are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const id = `enq-${Date.now()}`;
    db.prepare(
      "INSERT INTO enquiries (id, name, phone, email, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'New', ?)"
    ).run(
      id,
      body.name.trim(),
      body.phone.trim(),
      body.email?.trim() || null,
      body.subject?.trim() || "General Salon Enquiry",
      body.message.trim(),
      new Date().toISOString()
    );

    return NextResponse.json({ id, saved: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid enquiry payload" }, { status: 400 });
  }
}
