import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getStaff, recordAuditLog } from "@/lib/queries";
import { getDb } from "@/lib/sqlite";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    name?: string;
    designation?: string;
    experienceYears?: number;
    specialization?: string;
    bio?: string;
    skills?: string[];
    achievements?: string[];
    certifications?: string[];
    training?: string;
    photoUrl?: string;
    commissionPercent?: number;
    weeklyHoliday?: string;
    workStart?: string;
    workEnd?: string;
  };

  if (!body.name?.trim() || !body.designation?.trim()) {
    return NextResponse.json(
      { error: "Name and designation are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = `sty-${Date.now()}`;
  db.prepare(
    "INSERT INTO staff (id, name, designation, experience_years, specialization, bio, skills_json, achievements_json, certifications_json, training, photo_url, rating, commission_percent, weekly_holiday, work_start, work_end, is_active, is_featured, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.9, ?, ?, ?, ?, 1, 0, ?)"
  ).run(
    id,
    body.name.trim(),
    body.designation.trim(),
    Number(body.experienceYears) || 4,
    body.specialization?.trim() || "Hair & Beauty Styling",
    body.bio?.trim() || "Dedicated specialist delivering refined salon artistry.",
    JSON.stringify(body.skills || ["Styling", "Consultation"]),
    JSON.stringify(body.achievements || []),
    JSON.stringify(body.certifications || []),
    body.training?.trim() || "",
    body.photoUrl?.trim() || "/images/service-hair.jpg",
    Number(body.commissionPercent) || 15,
    body.weeklyHoliday || "Monday",
    body.workStart || "10:00",
    body.workEnd || "20:00",
    new Date().toISOString()
  );

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Add Staff Profile",
    entityType: "staff",
    entityId: id,
    details: body.name.trim(),
  });

  return NextResponse.json({ staff: getStaff(false) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    id?: string;
    name?: string;
    designation?: string;
    experienceYears?: number;
    specialization?: string;
    bio?: string;
    skills?: string[];
    achievements?: string[];
    certifications?: string[];
    commissionPercent?: number;
    weeklyHoliday?: string;
    workStart?: string;
    workEnd?: string;
    isActive?: boolean;
    isFeatured?: boolean;
  };
  if (!body.id) return NextResponse.json({ error: "Staff id required" }, { status: 400 });

  const current = getStaff(false).find((s) => s.id === body.id);
  if (!current) return NextResponse.json({ error: "Staff not found" }, { status: 404 });

  const db = getDb();
  db.prepare(
    "UPDATE staff SET name = ?, designation = ?, experience_years = ?, specialization = ?, bio = ?, skills_json = ?, achievements_json = ?, certifications_json = ?, commission_percent = ?, weekly_holiday = ?, work_start = ?, work_end = ?, is_active = ?, is_featured = ? WHERE id = ?"
  ).run(
    body.name?.trim() ?? current.name,
    body.designation?.trim() ?? current.designation,
    body.experienceYears !== undefined ? Number(body.experienceYears) : current.experienceYears,
    body.specialization?.trim() ?? current.specialization,
    body.bio?.trim() ?? current.bio,
    JSON.stringify(body.skills ?? current.skills),
    JSON.stringify(body.achievements ?? current.achievements),
    JSON.stringify(body.certifications ?? current.certifications),
    body.commissionPercent !== undefined ? Number(body.commissionPercent) : current.commissionPercent,
    body.weeklyHoliday ?? current.weeklyHoliday,
    body.workStart ?? current.workStart,
    body.workEnd ?? current.workEnd,
    body.isActive !== undefined ? (body.isActive ? 1 : 0) : current.isActive ? 1 : 0,
    body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : current.isFeatured ? 1 : 0,
    body.id
  );

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Update Staff Profile",
    entityType: "staff",
    entityId: body.id,
    details: body.name || current.name,
  });

  return NextResponse.json({ staff: getStaff(false) });
}

export async function DELETE(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Staff id required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM staff WHERE id = ?").run(id);
  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Delete Staff Profile",
    entityType: "staff",
    entityId: id,
  });
  return NextResponse.json({ staff: getStaff(false) });
}
