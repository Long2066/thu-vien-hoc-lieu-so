import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getServerSession } from "@/lib/auth";
import { createWalletTopupTx, findUserByEmail } from "@/lib/store";
import { createPayOSPaymentLink, getPayOSConfig } from "@/lib/payos";
import type { WalletTransaction } from "@/types/library";

const MIN_TOPUP = 10_000;
const MAX_TOPUP = 50_000_000;

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để nạp số dư vào ví." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const amount = Math.round(Number(body.amount || 0));

    if (!Number.isFinite(amount) || amount < MIN_TOPUP) {
      return NextResponse.json(
        { error: "Số tiền nạp tối thiểu là 10.000đ." },
        { status: 400 }
      );
    }
    if (amount > MAX_TOPUP) {
      return NextResponse.json(
        { error: "Số tiền nạp tối đa mỗi lần là 50.000.000đ." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(session.email);
    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản người dùng." },
        { status: 404 }
      );
    }

    const orderCode = Number(
      `${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`
    );
    const now = new Date().toISOString();
    const description = `NAPVI ${orderCode}`;
    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";
    const returnUrl = `${origin}/tai-khoan?tab=wallet&topupCode=${orderCode}`;
    const cancelUrl = `${origin}/tai-khoan?tab=wallet&cancelled=${orderCode}`;

    const payosConfig = getPayOSConfig();

    if (payosConfig.isConfigured) {
      const result = await createPayOSPaymentLink({
        orderCode,
        amount,
        description,
        buyerName: user.name,
        buyerEmail: user.email,
        buyerPhone: user.phone,
        items: [
          {
            name: `Nạp số dư ví Học Liệu Số`,
            quantity: 1,
            price: amount,
          },
        ],
        returnUrl,
        cancelUrl,
      });

      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 502 });
      }

      const qrDataUrl = await QRCode.toDataURL(result.data.qrCode, {
        width: 300,
        margin: 2,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      });

      const tx: WalletTransaction = {
        id: `wtx-top-${Date.now()}`,
        orderCode,
        userId: user.id,
        userEmail: user.email,
        type: "TOPUP",
        amount,
        status: "PENDING",
        paymentMode: "PAYOS_LIVE",
        description: result.data.description || description,
        payosCheckoutUrl: result.data.checkoutUrl,
        payosQrCode: result.data.qrCode,
        payosAccountNumber: result.data.accountNumber,
        payosAccountName: result.data.accountName,
        payosBin: result.data.bin,
        createdAt: now,
      };
      await createWalletTopupTx(tx);

      return NextResponse.json({ ok: true, transaction: tx, qrDataUrl });
    }

    // Demo PayOS VietQR mode
    const demoQrPayload = `VIETQR|PAYOS_DEMO|TOPUP:${orderCode}|AMOUNT:${amount}|DESC:${description}`;
    const qrDataUrl = await QRCode.toDataURL(demoQrPayload, {
      width: 300,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });

    const tx: WalletTransaction = {
      id: `wtx-top-${Date.now()}`,
      orderCode,
      userId: user.id,
      userEmail: user.email,
      type: "TOPUP",
      amount,
      status: "PENDING",
      paymentMode: "PAYOS_DEMO",
      description,
      payosQrCode: demoQrPayload,
      payosAccountNumber: "1903 8868 6868 (Demo)",
      payosAccountName: "THU VIEN HOC LIEU SO",
      payosBin: "970407",
      createdAt: now,
    };
    await createWalletTopupTx(tx);

    return NextResponse.json({ ok: true, transaction: tx, qrDataUrl });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Không thể tạo giao dịch nạp ví.",
      },
      { status: 500 }
    );
  }
}
