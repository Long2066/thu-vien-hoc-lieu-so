import { NextResponse } from "next/server";
import { isGoogleOAuthConfigured, setSessionCookie } from "@/lib/auth";
import { upsertGoogleUser } from "@/lib/store";

export async function POST(req: Request) {
  if (isGoogleOAuthConfigured()) {
    return NextResponse.json(
      { error: "Google OAuth Live đang bật. Vui lòng đăng nhập qua Google." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập email Google hợp lệ." },
        { status: 400 }
      );
    }

    const user = await upsertGoogleUser({
      name: name || email.split("@")[0],
      email,
    });

    if (user.blocked) {
      return NextResponse.json(
        { error: "Tài khoản này đang bị tạm khóa." },
        { status: 403 }
      );
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      provider: "google" as const,
      role: user.role,
    };
    await setSessionCookie(sessionUser);

    return NextResponse.json({ ok: true, user: sessionUser });
  } catch {
    return NextResponse.json(
      { error: "Không thể đăng nhập Google Demo." },
      { status: 500 }
    );
  }
}
