import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getServerSession, verifyAdminRequest } from "@/lib/auth";
import { completeWalletTopup, getWalletTxByOrderCode } from "@/lib/store";
import { fetchPayOSOrderStatus } from "@/lib/payos";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { orderCode: rawCode } = await context.params;
  const orderCode = Number(rawCode);
  if (!Number.isFinite(orderCode)) {
    return NextResponse.json({ error: "Mã giao dịch không hợp lệ." }, { status: 400 });
  }

  let tx = await getWalletTxByOrderCode(orderCode);
  if (!tx) {
    return NextResponse.json({ error: "Không tìm thấy giao dịch nạp ví." }, { status: 404 });
  }

  if (
    tx.userEmail.toLowerCase() !== session.email.toLowerCase() &&
    session.role !== "ADMIN"
  ) {
    return NextResponse.json({ error: "Không có quyền xem giao dịch này." }, { status: 403 });
  }

  let balance: number | undefined;
  if (tx.status === "PENDING" && tx.paymentMode === "PAYOS_LIVE") {
    const remote = await fetchPayOSOrderStatus(orderCode);
    if (remote && remote.status === "PAID") {
      const done = await completeWalletTopup(orderCode);
      if (done) {
        tx = done.tx;
        balance = done.balance;
      }
    }
  }

  let qrDataUrl: string | null = null;
  if (tx.payosQrCode && tx.status === "PENDING") {
    qrDataUrl = await QRCode.toDataURL(tx.payosQrCode, {
      width: 300,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
  }

  return NextResponse.json({ ok: true, transaction: tx, balance, qrDataUrl });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ orderCode: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const { orderCode: rawCode } = await context.params;
  const orderCode = Number(rawCode);
  const body = await req.json().catch(() => ({}));

  const tx = await getWalletTxByOrderCode(orderCode);
  if (!tx) {
    return NextResponse.json({ error: "Không tìm thấy giao dịch nạp ví." }, { status: 404 });
  }

  const isOwner = tx.userEmail.toLowerCase() === session.email.toLowerCase();
  const isAdmin = await verifyAdminRequest(req);

  if (
    body.action === "confirm_paid" &&
    ((tx.paymentMode === "PAYOS_DEMO" && isOwner) || isAdmin)
  ) {
    const done = await completeWalletTopup(orderCode);
    if (!done) {
      return NextResponse.json(
        { error: "Không thể hoàn tất giao dịch nạp ví." },
        { status: 500 }
      );
    }
    return NextResponse.json({
      ok: true,
      transaction: done.tx,
      balance: done.balance,
    });
  }

  return NextResponse.json(
    { error: "Hành động không được phép cho giao dịch này." },
    { status: 403 }
  );
}
