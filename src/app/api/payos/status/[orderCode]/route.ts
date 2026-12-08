import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { cancelOrder, getOrderByCode, markOrderPaid } from "@/lib/store";
import { fetchPayOSOrderStatus } from "@/lib/payos";
import { verifyAdminRequest } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  const { orderCode: rawCode } = await context.params;
  const orderCode = Number(rawCode);
  if (!Number.isFinite(orderCode)) {
    return NextResponse.json({ error: "Mã đơn không hợp lệ." }, { status: 400 });
  }

  let order = await getOrderByCode(orderCode);
  if (!order) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  if (order.status === "PENDING" && order.paymentMode === "PAYOS_LIVE") {
    const remote = await fetchPayOSOrderStatus(orderCode);
    if (remote && remote.status === "PAID") {
      order = (await markOrderPaid(orderCode)) || order;
    }
  }

  let qrDataUrl: string | null = null;
  if (order.payosQrCode && order.status === "PENDING") {
    qrDataUrl = await QRCode.toDataURL(order.payosQrCode, {
      width: 320,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
  }

  return NextResponse.json({ ok: true, order, qrDataUrl });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  const { orderCode: rawCode } = await context.params;
  const orderCode = Number(rawCode);
  const body = await req.json().catch(() => ({}));

  const order = await getOrderByCode(orderCode);
  if (!order) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  const isAdmin = await verifyAdminRequest(req);

  if (
    body.action === "confirm_paid" &&
    (order.paymentMode === "PAYOS_DEMO" || isAdmin)
  ) {
    const updated = await markOrderPaid(orderCode);
    return NextResponse.json({ ok: true, order: updated });
  }

  if (body.action === "cancel_order" && isAdmin) {
    const updated = await cancelOrder(orderCode);
    return NextResponse.json({ ok: true, order: updated });
  }

  return NextResponse.json(
    { error: "Hành động không được phép cho đơn hàng này." },
    { status: 403 }
  );
}
