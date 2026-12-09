import { NextResponse } from "next/server";
import { findUserByEmail, touchUserLastLogin } from "@/lib/store";
import {
  getAllowedAdminEmail,
  setSessionCookie,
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

    const allowedEmail = getAllowedAdminEmail();
    if (email !== allowedEmail) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu quản trị không chính xác." },
        { status: 401 }
      );
    }

    const envHash = (process.env.ADMIN_LOGIN_PASSWORD_HASH || "").trim();
    const dbUser = await findUserByEmail(allowedEmail);

    const passwordOk = envHash
      ? verifyPassword(password, envHash)
      : Boolean(
          dbUser &&
            !dbUser.blocked &&
            dbUser.role === "ADMIN" &&
            verifyPassword(password, dbUser.passwordHash)
        );

    if (!passwordOk) {
      return NextResponse.json(
        { error: "Tài khoản hoặc mật khẩu quản trị không chính xác." },
        { status: 401 }
      );
    }

    if (dbUser) {
      await touchUserLastLogin(dbUser.id);
    }

    const sessionUser = {
      id: dbUser?.id || "usr-sole-admin",
      name: dbUser?.name || "Quản trị viên",
      email: allowedEmail,
      avatar: dbUser?.avatar,
      provider: "email" as const,
      role: "ADMIN" as const,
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
