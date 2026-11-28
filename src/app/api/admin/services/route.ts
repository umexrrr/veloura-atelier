import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getServiceCategories, getServices, recordAuditLog } from "@/lib/queries";
import { getDb } from "@/lib/sqlite";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    kind?: "service" | "category";
    name?: string;
    description?: string;
    categoryId?: string;
    imageUrl?: string;
    price?: number;
    discountedPrice?: number | null;
    durationMins?: number;
    packageTag?: string | null;
    isFeatured?: boolean;
  };

  const db = getDb();

  if (body.kind === "category") {
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "Category name required" }, { status: 400 });
    }
    const id = `cat-${Date.now()}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    db.prepare(
      "INSERT INTO service_categories (id, name, slug, description, sort_order, is_active) VALUES (?, ?, ?, ?, 99, 1)"
    ).run(id, name, slug, body.description?.trim() || "");
    recordAuditLog({
      actorEmail: admin.email,
      actorRole: admin.role,
      action: "Create Service Category",
      entityType: "category",
      entityId: id,
      details: name,
    });
    return NextResponse.json({ categories: getServiceCategories(false) }, { status: 201 });
  }

  const name = body.name?.trim();
  const price = Number(body.price);
  const durationMins = Number(body.durationMins);
  if (!name || !body.categoryId || !price || price <= 0 || !durationMins) {
    return NextResponse.json(
      { error: "Name, category, valid price, and duration are required." },
      { status: 400 }
    );
  }

  const id = `srv-${Date.now()}`;
  db.prepare(
    "INSERT INTO services (id, category_id, name, description, image_url, price, discounted_price, duration_mins, package_tag, is_featured, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)"
  ).run(
    id,
    body.categoryId,
    name,
    body.description?.trim() || "Bespoke salon ritual tailored by our specialists.",
    body.imageUrl?.trim() || "/images/service-hair.jpg",
    price,
    body.discountedPrice ? Number(body.discountedPrice) : null,
    durationMins,
    body.packageTag?.trim() || null,
    body.isFeatured ? 1 : 0,
    new Date().toISOString()
  );

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Create Service",
    entityType: "service",
    entityId: id,
    details: `${name} (₹${price})`,
  });

  return NextResponse.json({ services: getServices(false) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    id?: string;
    name?: string;
    categoryId?: string;
    description?: string;
    imageUrl?: string;
    price?: number;
    discountedPrice?: number | null;
    durationMins?: number;
    packageTag?: string | null;
    isFeatured?: boolean;
    isActive?: boolean;
  };
  if (!body.id) {
    return NextResponse.json({ error: "Service id is required" }, { status: 400 });
  }

  const current = getServices(false).find((s) => s.id === body.id);
  if (!current) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const db = getDb();
  db.prepare(
    "UPDATE services SET name = ?, category_id = ?, description = ?, image_url = ?, price = ?, discounted_price = ?, duration_mins = ?, package_tag = ?, is_featured = ?, is_active = ? WHERE id = ?"
  ).run(
    body.name?.trim() ?? current.name,
    body.categoryId ?? current.categoryId,
    body.description?.trim() ?? current.description,
    body.imageUrl?.trim() ?? current.imageUrl,
    body.price !== undefined ? Number(body.price) : current.price,
    body.discountedPrice !== undefined ? body.discountedPrice : current.discountedPrice,
    body.durationMins !== undefined ? Number(body.durationMins) : current.durationMins,
    body.packageTag !== undefined ? body.packageTag : current.packageTag,
    body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : current.isFeatured ? 1 : 0,
    body.isActive !== undefined ? (body.isActive ? 1 : 0) : current.isActive ? 1 : 0,
    body.id
  );

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Update Service",
    entityType: "service",
    entityId: body.id,
    details: body.name || current.name,
  });

  return NextResponse.json({ services: getServices(false) });
}

export async function DELETE(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Service id required" }, { status: 400 });

  const db = getDb();
  db.prepare("DELETE FROM services WHERE id = ?").run(id);
  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Delete Service",
    entityType: "service",
    entityId: id,
  });

  return NextResponse.json({ services: getServices(false) });
}
