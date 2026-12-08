import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { PUBLIC_PREVIEW_DIR } from "@/lib/store";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  if (!Array.isArray(slug) || slug.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const resolvedRoot = path.resolve(PUBLIC_PREVIEW_DIR);
  const target = path.resolve(resolvedRoot, ...slug);

  // Prevent path traversal
  if (!target.startsWith(resolvedRoot + path.sep) && target !== resolvedRoot) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const buffer = await fs.readFile(target);
    const ext = path.extname(target).toLowerCase();
    const contentType = MIME_MAP[ext] || "application/octet-stream";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json({ error: "Preview not found" }, { status: 404 });
  }
}
