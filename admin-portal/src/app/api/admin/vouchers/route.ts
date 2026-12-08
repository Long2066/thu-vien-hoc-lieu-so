import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { deleteVoucher, upsertVoucher } from "@/lib/store";

export async function POST(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Vui lòng nhập mã giảm giá." }, { status: 400 });
    }
    const percent = body.percent ? Number(body.percent) : undefined;
    const amount = body.amount ? Number(body.amount) : undefined;
    if (!percent && !amount) {
      return NextResponse.json(
        { error: "Cần nhập mức giảm theo % hoặc số tiền VNĐ." },
        { status: 400 }
      );
    }

    const saved = await upsertVoucher({
      code,
      percent,
      amount,
      minOrder: body.minOrder ? Number(body.minOrder) : 0,
      active: body.active !== false,
      description: String(body.description || `Ưu đãi mã ${code}`).trim(),
    });
    return NextResponse.json({ ok: true, voucher: saved });
  } catch {
    return NextResponse.json({ error: "Lỗi lưu mã giảm giá." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code") || "";
  if (!code) {
    return NextResponse.json({ error: "Thiếu mã giảm giá." }, { status: 400 });
  }
  const ok = await deleteVoucher(code);
  return NextResponse.json({ ok });
}
