import { NextResponse } from "next/server";
import { setSessionCookie, verifyFirebaseIdToken } from "@/lib/auth";
import { upsertGoogleUser } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const idToken = String(body.idToken || "").trim();

    if (!idToken) {
      return NextResponse.json(
        { error: "Thiếu mã xác thực Google (idToken)." },
        { status: 400 }
      );
    }

    const verified = await verifyFirebaseIdToken(idToken);
    if (!verified || !verified.email) {
      return NextResponse.json(
        { error: "Phiên xác thực Google không hợp lệ hoặc đã hết hạn." },
        { status: 401 }
      );
    }

    const user = await upsertGoogleUser({
      email: verified.email,
      name: verified.name,
      avatar: verified.avatar,
    });

    if (user.blocked) {
      return NextResponse.json(
        { error: "Tài khoản này đang bị tạm khóa." },
        { status: 403 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        {
          error: `Tài khoản ${user.email} không có quyền Quản trị viên. Vui lòng dùng tài khoản Admin.`,
        },
        { status: 403 }
      );
    }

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
      { error: "Không thể xác thực tài khoản Google lúc này." },
      { status: 500 }
    );
  }
}
