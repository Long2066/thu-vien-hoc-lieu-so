import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { findUserByEmail, payOrderWithWallet, readDatabase } from "@/lib/store";
import type { OrderItem, OrderRecord } from "@/types/library";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập trước khi thanh toán bằng ví." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const {
      resourceIds,
      customerName,
      customerEmail,
      customerPhone,
      discountCode,
    } = body;

    if (!Array.isArray(resourceIds) || resourceIds.length === 0) {
      return NextResponse.json({ error: "Giỏ hàng đang trống." }, { status: 400 });
    }

    const user = await findUserByEmail(session.email);
    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản." }, { status: 404 });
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
    const orderCode = Number(
      `${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`
    );
    const now = new Date().toISOString();

    const orderDraft: OrderRecord = {
      orderCode,
      customerName: String(customerName || user.name).trim(),
      customerEmail: String(customerEmail || user.email).trim().toLowerCase(),
      customerPhone: customerPhone
        ? String(customerPhone).trim()
        : user.phone || undefined,
      items,
      subtotal,
      discountCode: appliedCode,
      discountAmount,
      totalAmount,
      status: "PAID",
      paymentMode: totalAmount === 0 ? "FREE" : "WALLET",
      createdAt: now,
      paidAt: now,
    };

    const result = await payOrderWithWallet({
      userId: user.id,
      order: orderDraft,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, balance: result.balance },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      order: result.order,
      balance: result.balance,
      transaction: result.tx,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi thanh toán bằng số dư ví.",
      },
      { status: 500 }
    );
  }
}
