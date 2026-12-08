import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { createOrder, readDatabase } from "@/lib/store";
import { createPayOSPaymentLink, getPayOSConfig } from "@/lib/payos";
import { getServerSession } from "@/lib/auth";
import type { OrderItem, OrderRecord } from "@/types/library";

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập bằng Google hoặc Email trước khi thanh toán." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      resourceIds,
      customerName,
      customerEmail,
      customerPhone,
      discountCode,
    } = body;

    if (!Array.isArray(resourceIds) || resourceIds.length === 0) {
      return NextResponse.json(
        { error: "Giỏ hàng đang trống." },
        { status: 400 }
      );
    }

    if (!customerEmail || !String(customerEmail).includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập email hợp lệ để nhận học liệu." },
        { status: 400 }
      );
    }

    const db = await readDatabase();
    const matchedResources = resourceIds
      .map((id: string) => db.resources.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    if (matchedResources.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy học liệu hợp lệ." },
        { status: 404 }
      );
    }

    const items: OrderItem[] = matchedResources.map((r) => ({
      resourceId: r.id,
      slug: r.slug,
      title: r.title,
      price: r.price,
      level: r.level,
      kind: r.kind,
      formats: r.formats,
    }));

    const subtotal = items.reduce((sum, item) => sum + item.price, 0);

    let discountAmount = 0;
    let appliedCode: string | undefined;
    if (discountCode && subtotal > 0) {
      const normalized = String(discountCode).trim().toUpperCase();
      const voucher = db.vouchers.find(
        (v) => v.active && v.code.toUpperCase() === normalized
      );
      if (voucher && (!voucher.minOrder || subtotal >= voucher.minOrder)) {
        appliedCode = voucher.code;
        if (voucher.percent) {
          discountAmount = Math.round((subtotal * voucher.percent) / 100);
        } else if (voucher.amount) {
          discountAmount = voucher.amount;
        }
        discountAmount = Math.min(discountAmount, subtotal);
      }
    }

    const totalAmount = Math.max(0, subtotal - discountAmount);
    const orderCode = Number(`${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`);
    const now = new Date().toISOString();

    // Free order flow: instant unlock!
    if (totalAmount === 0) {
      const freeOrder: OrderRecord = {
        orderCode,
        customerName: String(customerName || "Khách hàng").trim(),
        customerEmail: String(customerEmail).trim(),
        customerPhone: customerPhone ? String(customerPhone).trim() : undefined,
        items,
        subtotal,
        discountCode: appliedCode,
        discountAmount,
        totalAmount: 0,
        status: "PAID",
        paymentMode: "FREE",
        createdAt: now,
        paidAt: now,
      };
      await createOrder(freeOrder);
      return NextResponse.json({
        ok: true,
        order: freeOrder,
        qrDataUrl: null,
      });
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL ||
      req.headers.get("origin") ||
      "http://localhost:3000";
    const returnUrl = `${origin}/thanh-toan?orderCode=${orderCode}&status=PAID`;
    const cancelUrl = `${origin}/thanh-toan?orderCode=${orderCode}&status=CANCELLED`;
    const description = `HLS ${orderCode}`;

    const payosConfig = getPayOSConfig();
    if (payosConfig.isConfigured) {
      const result = await createPayOSPaymentLink({
        orderCode,
        amount: totalAmount,
        description,
        buyerName: String(customerName || "Khach hang").trim(),
        buyerEmail: String(customerEmail).trim(),
        buyerPhone: customerPhone ? String(customerPhone).trim() : undefined,
        items: items.map((i) => ({
          name: i.title.slice(0, 60),
          quantity: 1,
          price: i.price,
        })),
        returnUrl,
        cancelUrl,
      });

      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 502 });
      }

      const qrDataUrl = await QRCode.toDataURL(result.data.qrCode, {
        width: 320,
        margin: 2,
        color: { dark: "#0F172A", light: "#FFFFFF" },
      });

      const liveOrder: OrderRecord = {
        orderCode,
        customerName: String(customerName || "Khách hàng").trim(),
        customerEmail: String(customerEmail).trim(),
        customerPhone: customerPhone ? String(customerPhone).trim() : undefined,
        items,
        subtotal,
        discountCode: appliedCode,
        discountAmount,
        totalAmount,
        status: "PENDING",
        paymentMode: "PAYOS_LIVE",
        payosCheckoutUrl: result.data.checkoutUrl,
        payosQrCode: result.data.qrCode,
        payosAccountNumber: result.data.accountNumber,
        payosAccountName: result.data.accountName,
        payosBin: result.data.bin,
        payosDescription: result.data.description,
        createdAt: now,
      };
      await createOrder(liveOrder);

      return NextResponse.json({
        ok: true,
        order: liveOrder,
        qrDataUrl,
      });
    }

    // Demo PayOS VietQR mode when keys aren't configured yet
    const demoQrPayload = `VIETQR|PAYOS_DEMO|ORDER:${orderCode}|AMOUNT:${totalAmount}|DESC:${description}`;
    const qrDataUrl = await QRCode.toDataURL(demoQrPayload, {
      width: 320,
      margin: 2,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });

    const demoOrder: OrderRecord = {
      orderCode,
      customerName: String(customerName || "Khách hàng").trim(),
      customerEmail: String(customerEmail).trim(),
      customerPhone: customerPhone ? String(customerPhone).trim() : undefined,
      items,
      subtotal,
      discountCode: appliedCode,
      discountAmount,
      totalAmount,
      status: "PENDING",
      paymentMode: "PAYOS_DEMO",
      payosQrCode: demoQrPayload,
      payosAccountNumber: "1903 8868 6868 (Demo)",
      payosAccountName: "THU VIEN HOC LIEU SO",
      payosBin: "970407",
      payosDescription: description,
      createdAt: now,
    };
    await createOrder(demoOrder);

    return NextResponse.json({
      ok: true,
      order: demoOrder,
      qrDataUrl,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Không thể tạo đơn thanh toán.",
      },
      { status: 500 }
    );
  }
}
