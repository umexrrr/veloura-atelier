import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getInventoryProducts,
  getStockTransactions,
  recordAuditLog,
} from "@/lib/queries";
import { getDb } from "@/lib/sqlite";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    sku?: string;
    name?: string;
    brand?: string;
    purchasePrice?: number;
    sellingPrice?: number;
    stockQty?: number;
    lowStockThreshold?: number;
    supplierName?: string;
    supplierPhone?: string;
  };

  if (!body.name?.trim() || !body.sku?.trim()) {
    return NextResponse.json(
      { error: "SKU and product name are required." },
      { status: 400 }
    );
  }

  const db = getDb();
  const id = `prd-${Date.now()}`;
  const qty = Number(body.stockQty) || 0;
  db.prepare(
    "INSERT INTO inventory_products (id, sku, name, brand, purchase_price, selling_price, stock_qty, low_stock_threshold, supplier_name, supplier_phone, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)"
  ).run(
    id,
    body.sku.trim().toUpperCase(),
    body.name.trim(),
    body.brand?.trim() || "Veloura",
    Number(body.purchasePrice) || 0,
    Number(body.sellingPrice) || 0,
    qty,
    Number(body.lowStockThreshold) || 5,
    body.supplierName?.trim() || "Primary Supplier",
    body.supplierPhone?.trim() || ""
  );

  if (qty > 0) {
    db.prepare(
      "INSERT INTO stock_transactions (id, product_id, change_qty, reason, reference_id, created_at) VALUES (?, ?, ?, 'Initial Stock Purchase', NULL, ?)"
    ).run(`stk-${Date.now()}`, id, qty, new Date().toISOString());
  }

  recordAuditLog({
    actorEmail: admin.email,
    actorRole: admin.role,
    action: "Add Inventory Product",
    entityType: "inventory",
    entityId: id,
    details: `${body.name.trim()} (${qty} units)`,
  });

  return NextResponse.json(
    { inventory: getInventoryProducts(), stockTransactions: getStockTransactions() },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as {
    id?: string;
    adjustQty?: number;
    reason?: string;
    sellingPrice?: number;
    purchasePrice?: number;
    lowStockThreshold?: number;
  };
  if (!body.id) return NextResponse.json({ error: "Product id required" }, { status: 400 });

  const current = getInventoryProducts().find((p) => p.id === body.id);
  if (!current) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const db = getDb();
  if (body.adjustQty !== undefined && body.adjustQty !== 0) {
    const delta = Number(body.adjustQty);
    db.prepare(
      "UPDATE inventory_products SET stock_qty = MAX(stock_qty + ?, 0) WHERE id = ?"
    ).run(delta, current.id);
    db.prepare(
      "INSERT INTO stock_transactions (id, product_id, change_qty, reason, reference_id, created_at) VALUES (?, ?, ?, ?, NULL, ?)"
    ).run(
      `stk-${Date.now()}`,
      current.id,
      delta,
      body.reason?.trim() || (delta > 0 ? "Stock Restock" : "Manual Adjustment"),
      new Date().toISOString()
    );
  }

  if (
    body.sellingPrice !== undefined ||
    body.purchasePrice !== undefined ||
    body.lowStockThreshold !== undefined
  ) {
    db.prepare(
      "UPDATE inventory_products SET selling_price = ?, purchase_price = ?, low_stock_threshold = ? WHERE id = ?"
    ).run(
      body.sellingPrice !== undefined ? Number(body.sellingPrice) : current.sellingPrice,
      body.purchasePrice !== undefined ? Number(body.purchasePrice) : current.purchasePrice,
      body.lowStockThreshold !== undefined
        ? Number(body.lowStockThreshold)
        : current.lowStockThreshold,
      current.id
    );
  }

  return NextResponse.json({
    inventory: getInventoryProducts(),
    stockTransactions: getStockTransactions(),
  });
}
