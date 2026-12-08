import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { findUserByEmail, toggleUserSavedResource } from "@/lib/store";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để lưu học liệu yêu thích." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const resourceId = String(body.resourceId || "").trim();
    if (!resourceId) {
      return NextResponse.json(
        { error: "Thiếu mã học liệu." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(session.email);
    if (!user) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản." },
        { status: 404 }
      );
    }

    const result = await toggleUserSavedResource(user.id, resourceId);
    if (!result) {
      return NextResponse.json(
        { error: "Không thể cập nhật danh sách lưu." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "Lỗi xử lý lưu học liệu." },
      { status: 500 }
    );
  }
}
