import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import {
  findUserByEmail,
  purchaseSingleDownloadWithWallet,
} from "@/lib/store";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập trước khi tải học liệu." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const resourceId = String(body.resourceId || "").trim();
    if (!resourceId) {
      return NextResponse.json(
        { error: "Thiếu mã học liệu cần tải." },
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

    const result = await purchaseSingleDownloadWithWallet({
      userId: user.id,
      resourceId,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          insufficient: Boolean(result.insufficient),
          balance: result.balance,
          required: result.required,
          shortfall: result.shortfall,
        },
        { status: result.insufficient ? 402 : 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      orderCode: result.orderCode,
      price: result.price,
      balance: result.balance,
      downloadUrl: `/api/download/${encodeURIComponent(resourceId)}?orderCode=${result.orderCode}`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Không thể xử lý lượt tải bằng ví.",
      },
      { status: 500 }
    );
  }
}
