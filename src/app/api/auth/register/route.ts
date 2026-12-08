import { NextResponse } from "next/server";
import { createEmailUser, findUserByEmail } from "@/lib/store";
import {
  isValidEmail,
  setSessionCookie,
  syncEmailUserToFirebaseAuth,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ tên tối thiểu 2 ký tự." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Địa chỉ email không đúng định dạng (VD: tenban@gmail.com)." },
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

    // Create immediately in Firestore + local store (no mandatory email verification)
    const user = await createEmailUser({ name, email, password });

    // Best-effort sync to Firebase Auth so email accounts also appear in Firebase Auth console
    await syncEmailUserToFirebaseAuth({ email, password, name });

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
      { error: "Không thể đăng ký lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
