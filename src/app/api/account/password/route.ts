import { NextResponse } from "next/server";
import { getServerSession, verifyPassword } from "@/lib/auth";
import { findUserByEmail, updateUserPassword } from "@/lib/store";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để đổi mật khẩu." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu mới cần tối thiểu 6 ký tự." },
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

    // If user already has a password, require verifying current password
    if (user.passwordHash) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Vui lòng nhập mật khẩu hiện tại." },
          { status: 400 }
        );
      }
      if (!verifyPassword(currentPassword, user.passwordHash)) {
        return NextResponse.json(
          { error: "Mật khẩu hiện tại chưa chính xác." },
          { status: 401 }
        );
      }
    }

    await updateUserPassword(user.id, newPassword);
    return NextResponse.json({
      ok: true,
      message: user.passwordHash
        ? "Đã đổi mật khẩu thành công."
        : "Đã đặt mật khẩu bổ sung — bạn có thể đăng nhập bằng cả Email và Google.",
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể cập nhật mật khẩu lúc này." },
      { status: 500 }
    );
  }
}
