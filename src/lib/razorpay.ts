import crypto from "node:crypto";

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  return {
    configured: Boolean(keyId && keySecret),
    keyId,
    keySecret,
  };
}

export async function createRazorpayOrder(params: {
  amountInINR: number;
  receipt: string;
}) {
  const cfg = getRazorpayConfig();
  if (!cfg.configured) {
    return {
      configured: false as const,
      error:
        "Razorpay API keys (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured. Please use Pay at Salon or configure keys in .env.local.",
    };
  }

  const auth = Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(params.amountInINR * 100),
      currency: "INR",
      receipt: params.receipt,
    }),
  });

  const data = (await res.json()) as { id?: string; error?: { description?: string } };
  if (!res.ok || !data.id) {
    return {
      configured: true as const,
      error: data.error?.description || "Unable to create Razorpay order",
    };
  }

  return {
    configured: true as const,
    orderId: data.id,
    keyId: cfg.keyId,
  };
}

export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const cfg = getRazorpayConfig();
  if (!cfg.configured) return false;
  const expected = crypto
    .createHmac("sha256", cfg.keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  return expected === params.signature;
}
