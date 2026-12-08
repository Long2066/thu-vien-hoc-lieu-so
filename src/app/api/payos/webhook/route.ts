import { NextResponse } from "next/server";
import { getPayOSConfig, verifyPayOSWebhookSignature } from "@/lib/payos";
import { completeWalletTopup, markOrderPaid } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const { data, signature, code, success } = payload || {};

    // PayOS sends a test webhook ping when configuring Webhook URL in dashboard
    if (!data || typeof data !== "object") {
      return NextResponse.json({ success: true, message: "Webhook active" });
    }

    const config = getPayOSConfig();
    if (config.isConfigured) {
      const valid = verifyPayOSWebhookSignature(
        data as Record<string, unknown>,
        String(signature || ""),
        config.checksumKey
      );
      if (!valid) {
        return NextResponse.json(
          { success: false, error: "Invalid PayOS signature" },
          { status: 400 }
        );
      }
    }

    const orderCode = Number((data as Record<string, unknown>).orderCode);
    const isSuccess = code === "00" || success === true;

    if (isSuccess && Number.isFinite(orderCode) && orderCode > 0) {
      const paidOrder = await markOrderPaid(orderCode);
      if (!paidOrder) {
        await completeWalletTopup(orderCode);
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "/api/payos/webhook",
    message: "PayOS Webhook sẵn sàng nhận xác nhận giao dịch.",
  });
}
