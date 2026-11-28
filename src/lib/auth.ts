import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cookies } from "next/headers";
import type { UserRole } from "./types";

export const CUSTOMER_COOKIE = "veloura_customer_session";
export const ADMIN_COOKIE = "veloura_admin_session";

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  exp: number;
}

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  if (process.env.VERCEL) {
    return crypto
      .createHash("sha256")
      .update(process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || "veloura-vercel")
      .digest("hex");
  }
  const secretDir = path.join(os.tmpdir(), "veloura-data");
  const localDir = path.join(process.cwd(), "data");
  const targetDir = fs.existsSync(localDir) ? localDir : secretDir;
  const secretPath = path.join(targetDir, ".auth-secret");
  try {
    if (fs.existsSync(secretPath)) {
      return fs.readFileSync(secretPath, "utf-8").trim();
    }
    fs.mkdirSync(localDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(path.join(localDir, ".auth-secret"), generated, "utf-8");
    return generated;
  } catch {
    return crypto.createHash("sha256").update(process.cwd()).digest("hex");
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function signSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const payload = verifySessionToken(store.get(CUSTOMER_COOKIE)?.value);
  if (!payload || payload.role !== "customer") return null;
  return payload;
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const payload = verifySessionToken(store.get(ADMIN_COOKIE)?.value);
  if (
    !payload ||
    !["owner_admin", "reception_staff", "stylist_staff"].includes(payload.role)
  ) {
    return null;
  }
  return payload;
}

export function hasAdminPermission(
  role: UserRole,
  module: "reports" | "expenses" | "settings" | "billing" | "all"
): boolean {
  if (role === "owner_admin") return true;
  if (role === "reception_staff") {
    return module === "billing";
  }
  return false;
}
