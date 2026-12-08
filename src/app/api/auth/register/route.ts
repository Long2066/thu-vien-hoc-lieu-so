import { NextResponse } from "next/server";
import { createEmailUser, findUserByEmail } from "@/lib/store";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ tên hợp lệ." },
        { status: 400 }
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Địa chỉ email không hợp lệ." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu cần tối thiểu 6 ký tự." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập." },
        { status: 409 }
      );
    }

    const user = await createEmailUser({ name, email, password });
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      provider: user.provider,
      role: user.role,
    };
    await setSessionCookie(sessionUser);

    return NextResponse.json({ ok: true, user: sessionUser }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể đăng ký lúc này." },
      { status: 500 }
    );
  }
}
