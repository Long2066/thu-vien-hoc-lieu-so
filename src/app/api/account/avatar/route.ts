import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getServerSession, setSessionCookie } from "@/lib/auth";
import {
  findUserByEmail,
  PUBLIC_PREVIEW_DIR,
  updateUserProfile,
} from "@/lib/store";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập để đổi ảnh đại diện." },
      { status: 401 }
    );
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp ảnh hợp lệ." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ảnh đại diện tối đa 3 MB." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase() || ".png";
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh định dạng PNG, JPG, WebP hoặc GIF." },
        { status: 400 }
      );
    }

    const avatarDir = path.join(PUBLIC_PREVIEW_DIR, "avatars");
    await fs.mkdir(avatarDir, { recursive: true });
    const fileName = `avt-${session.id.replace(/[^a-zA-Z0-9-]/g, "")}-${Date.now()}${ext}`;
    const fullPath = path.join(avatarDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buffer);

    const avatarUrl = `/uploads/previews/avatars/${fileName}`;
    const dbUser = await findUserByEmail(session.email);
    if (dbUser) {
      const updated = await updateUserProfile(dbUser.id, { avatar: avatarUrl });
      if (updated) {
        await setSessionCookie({
          id: updated.id,
          name: updated.name,
          email: updated.email,
          avatar: updated.avatar,
          provider: updated.provider,
          role: updated.role,
        });
      }
    }

    return NextResponse.json({ ok: true, avatarUrl });
  } catch {
    return NextResponse.json(
      { error: "Không thể tải ảnh đại diện lúc này." },
      { status: 500 }
    );
  }
}
