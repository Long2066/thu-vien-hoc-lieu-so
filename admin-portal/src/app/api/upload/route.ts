import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { PRIVATE_STORAGE_DIR, PUBLIC_PREVIEW_DIR } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";

export async function POST(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền tải tệp." }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "preview"); // "preview" | "source"

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Không tìm thấy tệp tải lên." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = path.extname(file.name).toLowerCase() || ".bin";
    const safeBase = path
      .basename(file.name, ext)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9-_]/g, "-")
      .slice(0, 48);
    const finalName = `${Date.now()}-${safeBase || "file"}${ext}`;

    if (kind === "source") {
      await fs.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
      const target = path.join(PRIVATE_STORAGE_DIR, finalName);
      await fs.writeFile(target, buffer);
      const mb = (buffer.length / (1024 * 1024)).toFixed(1);
      return NextResponse.json({
        ok: true,
        filePath: finalName,
        fileSize: `${mb} MB`,
      });
    } else {
      await fs.mkdir(PUBLIC_PREVIEW_DIR, { recursive: true });
      const target = path.join(PUBLIC_PREVIEW_DIR, finalName);
      await fs.writeFile(target, buffer);
      return NextResponse.json({
        ok: true,
        url: `/uploads/previews/${finalName}`,
      });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tải tệp lên máy chủ." },
      { status: 500 }
    );
  }
}
