import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/auth";
import { updateUserAdmin } from "@/lib/store";

export async function PATCH(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền truy cập." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { userId, role, blocked, walletDelta, walletNote } = body;
    if (!userId) {
      return NextResponse.json({ error: "Thiếu mã người dùng." }, { status: 400 });
    }
    const parsedDelta =
      typeof walletDelta === "number" && Number.isFinite(walletDelta)
        ? Math.round(walletDelta)
        : undefined;

    const updated = await updateUserAdmin(String(userId), {
      role: role === "ADMIN" || role === "USER" ? role : undefined,
      blocked: typeof blocked === "boolean" ? blocked : undefined,
      walletDelta: parsedDelta,
      walletNote: typeof walletNote === "string" ? walletNote : undefined,
    });
    if (!updated) {
      return NextResponse.json({ error: "Không tìm thấy người dùng." }, { status: 404 });
    }
    const { passwordHash: _ignored, ...safe } = updated;
    return NextResponse.json({ ok: true, user: safe });
  } catch {
    return NextResponse.json({ error: "Lỗi cập nhật người dùng." }, { status: 500 });
  }
}
