import { NextResponse } from "next/server";
import { cancelOrder, getOrderByCode, markOrderPaid } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 401 });
  }

  const { orderCode: rawCode } = await context.params;
  const orderCode = Number(rawCode);
  const body = await req.json().catch(() => ({}));

  const order = await getOrderByCode(orderCode);
  if (!order) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  if (body.action === "confirm_paid") {
    const updated = await markOrderPaid(orderCode);
    return NextResponse.json({ ok: true, order: updated });
  }

  if (body.action === "cancel_order") {
    const updated = await cancelOrder(orderCode);
    return NextResponse.json({ ok: true, order: updated });
  }

  return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
}
