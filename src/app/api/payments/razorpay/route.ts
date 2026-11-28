import { NextResponse } from "next/server";
import {
  createRazorpayOrder,
  getRazorpayConfig,
  verifyRazorpaySignature,
} from "@/lib/razorpay";

export async function GET() {
  const cfg = getRazorpayConfig();
  return NextResponse.json({
    configured: cfg.configured,
    keyId: cfg.keyId || null,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "create_order" | "verify";
      amountInINR?: number;
      receipt?: string;
      orderId?: string;
      paymentId?: string;
      signature?: string;
    };

    if (body.action === "verify") {
      if (!body.orderId || !body.paymentId || !body.signature) {
        return NextResponse.json(
          { error: "Missing payment verification fields" },
          { status: 400 }
        );
      }
      const valid = verifyRazorpaySignature({
        orderId: body.orderId,
        paymentId: body.paymentId,
        signature: body.signature,
      });
      if (!valid) {
        return NextResponse.json(
          { error: "Payment signature verification failed" },
          { status: 400 }
        );
      }
      return NextResponse.json({ verified: true });
    }

    const amount = Number(body.amountInINR);
    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Valid amount is required" }, { status: 400 });
    }

    const order = await createRazorpayOrder({
      amountInINR: amount,
      receipt: body.receipt || `rcpt_${Date.now()}`,
    });
    if ("error" in order) {
      return NextResponse.json(
        { configured: order.configured, error: order.error },
        { status: order.configured ? 502 : 503 }
      );
    }
    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: "Invalid payment request" }, { status: 400 });
  }
}
