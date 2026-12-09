import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { PRIVATE_STORAGE_DIR, PUBLIC_PREVIEW_DIR } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";

function buildSafeName(fileName: string, suffix?: string): string {
  const ext = path.extname(fileName).toLowerCase() || ".bin";
  const safeBase = path
    .basename(fileName, ext)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 6);
  const tag = suffix ? `-${suffix}-${rand}` : `-${rand}`;
  return `${Date.now()}${tag}-${safeBase || "file"}${ext}`;
}

export async function POST(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json(
      { error: "Không có quyền tải tệp." },
      { status: 401 }
    );
  }

  try {
    const form = await req.formData();
    const rawFiles = [...form.getAll("files"), ...form.getAll("file")];
    const files = rawFiles.filter(
      (f): f is File => f instanceof File && f.size > 0
    );
    const kind = String(form.get("kind") || "preview"); // "preview" | "source"

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy tệp tải lên." },
        { status: 400 }
      );
    }

    if (kind === "source") {
      const file = files[0];
      const buffer = Buffer.from(await file.arrayBuffer());
      const finalName = buildSafeName(file.name);
      await fs.mkdir(PRIVATE_STORAGE_DIR, { recursive: true });
      const target = path.join(PRIVATE_STORAGE_DIR, finalName);
      await fs.writeFile(target, buffer);
      const mb = (buffer.length / (1024 * 1024)).toFixed(1);
      return NextResponse.json({
        ok: true,
        filePath: finalName,
        fileSize: `${mb} MB`,
      });
    }

    await fs.mkdir(PUBLIC_PREVIEW_DIR, { recursive: true });
    const urls: string[] = [];
    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      const buffer = Buffer.from(await file.arrayBuffer());
      const finalName = buildSafeName(file.name, String(idx));
      const target = path.join(PUBLIC_PREVIEW_DIR, finalName);
      await fs.writeFile(target, buffer);
      urls.push(`/uploads/previews/${finalName}`);
    }

    return NextResponse.json({
      ok: true,
      url: urls[0],
      urls,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Lỗi tải tệp lên máy chủ.",
      },
      { status: 500 }
    );
  }
}
