import { NextResponse } from "next/server";
import {
  createEmailUser,
  findUserByEmail,
  touchUserLastLogin,
} from "@/lib/store";
import {
  isValidEmail,
  setSessionCookie,
  verifyEmailViaFirebaseAuth,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ email và mật khẩu." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Địa chỉ email không đúng định dạng." },
        { status: 400 }
      );
    }

    let user = await findUserByEmail(email);

    // Fallback: if account was created directly in Firebase Auth, authenticate & sync it locally
    if (!user) {
      const fbAccount = await verifyEmailViaFirebaseAuth({ email, password });
      if (fbAccount) {
        user = await createEmailUser({
          name: fbAccount.name,
          email: fbAccount.email,
          password,
        });
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: "Tài khoản không tồn tại. Vui lòng kiểm tra lại email hoặc Đăng ký mới." },
        { status: 401 }
      );
    }

    if (user.blocked) {
      return NextResponse.json(
        { error: "Tài khoản này đang bị tạm khóa. Vui lòng liên hệ hỗ trợ." },
        { status: 403 }
      );
    }

    if (user.provider === "google" && !user.passwordHash) {
      return NextResponse.json(
        { error: "Email này đăng ký bằng Google. Hãy chọn Tiếp tục với Google." },
        { status: 400 }
      );
    }

    const passwordValid =
      verifyPassword(password, user.passwordHash) ||
      Boolean(await verifyEmailViaFirebaseAuth({ email, password }));

    if (!passwordValid) {
      return NextResponse.json(
        { error: "Mật khẩu chưa chính xác." },
        { status: 401 }
      );
    }

    await touchUserLastLogin(user.id);
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      provider: user.provider,
      role: user.role,
    };
    await setSessionCookie(sessionUser);

    return NextResponse.json({ ok: true, user: sessionUser });
  } catch {
    return NextResponse.json(
      { error: "Lỗi đăng nhập hệ thống." },
      { status: 500 }
    );
  }
}
