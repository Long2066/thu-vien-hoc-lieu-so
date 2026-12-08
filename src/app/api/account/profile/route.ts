import { NextResponse } from "next/server";
import { getServerSession, setSessionCookie } from "@/lib/auth";
import { findUserByEmail, updateUserProfile } from "@/lib/store";
import type { UserOccupation } from "@/types/library";

const VALID_OCCUPATIONS: UserOccupation[] = ["teacher", "student", "other"];

export async function PATCH(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để cập nhật hồ sơ." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    const phone = typeof body.phone === "string" ? body.phone.trim() : undefined;
    const organization =
      typeof body.organization === "string"
        ? body.organization.trim().slice(0, 120)
        : undefined;
    const avatar =
      typeof body.avatar === "string" ? body.avatar.trim() : undefined;
    const occupation = VALID_OCCUPATIONS.includes(body.occupation)
      ? (body.occupation as UserOccupation)
      : undefined;

    if (name !== undefined && name.length < 2) {
      return NextResponse.json(
        { error: "Họ tên hiển thị cần tối thiểu 2 ký tự." },
        { status: 400 }
      );
    }
    if (phone && !/^[0-9+\s().-]{8,20}$/.test(phone)) {
      return NextResponse.json(
        { error: "Số điện thoại / Zalo chưa đúng định dạng." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(session.email);
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản." },
        { status: 404 }
      );
    }

    const updated = await updateUserProfile(existing.id, {
      name,
      phone,
      occupation,
      organization,
      avatar,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Không thể cập nhật hồ sơ." },
        { status: 500 }
      );
    }

    const sessionUser = {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      avatar: updated.avatar,
      provider: updated.provider,
      role: updated.role,
    };
    await setSessionCookie(sessionUser);

    return NextResponse.json({
      ok: true,
      user: {
        ...sessionUser,
        phone: updated.phone || "",
        occupation: updated.occupation || "other",
        organization: updated.organization || "",
        walletBalance: updated.walletBalance || 0,
        hasPassword: Boolean(updated.passwordHash),
        savedResourceIds: updated.savedResourceIds || [],
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Lỗi cập nhật hồ sơ cá nhân." },
      { status: 500 }
    );
  }
}
