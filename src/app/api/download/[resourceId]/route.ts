import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import {
  consumeDownloadPass,
  incrementResourceDownloads,
  PRIVATE_STORAGE_DIR,
  readDatabase,
} from "@/lib/store";
import { getServerSession } from "@/lib/auth";

export async function GET(
  req: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập bằng Google hoặc Email để tải học liệu." },
      { status: 401 }
    );
  }

  const { resourceId } = await context.params;
  const { searchParams } = new URL(req.url);
  const orderCodeRaw = searchParams.get("orderCode");
  const orderCode = orderCodeRaw ? Number(orderCodeRaw) : undefined;

  const db = await readDatabase();
  const resource = db.resources.find(
    (r) => r.id === resourceId || r.slug === resourceId
  );

  if (!resource) {
    return NextResponse.json(
      { error: "Không tìm thấy học liệu." },
      { status: 404 }
    );
  }

  // Pay-per-download entitlement:
  // - Free (0đ): allowed immediately after login
  // - Paid (>0đ): must consume an unused single-download pass from a PAID order
  let usedOrderCode = orderCode;
  if (resource.price > 0) {
    const pass = await consumeDownloadPass({
      userEmail: session.email,
      resourceId: resource.id,
      orderCode:
        orderCode && Number.isFinite(orderCode) ? orderCode : undefined,
    });
    if (!pass.ok) {
      return NextResponse.json({ error: pass.reason }, { status: 403 });
    }
    usedOrderCode = pass.orderCode;
  } else {
    await incrementResourceDownloads(resource.id);
  }

  // Stream real uploaded file from storage/private
  if (resource.filePath) {
    const safeName = path.basename(resource.filePath);
    const fullPath = path.join(PRIVATE_STORAGE_DIR, safeName);
    try {
      const fileBuffer = await fs.readFile(fullPath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(
            safeName
          )}"`,
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    } catch {
      // Fallback below if file was moved
    }
  }

  // Fallback text package when no source file is attached yet
  const guideContent = [
    `================================================================`,
    `THƯ VIỆN HỌC LIỆU SỐ – XÁC NHẬN LƯỢT TẢI HỌC LIỆU`,
    `================================================================`,
    `Tên học liệu : ${resource.title}`,
    `Phân khu     : ${
      resource.level === "thpt"
        ? `THPT – Bộ sách Kết nối tri thức (Lớp ${resource.grade} · ${resource.subjectName})`
        : resource.level === "khac"
          ? `Kho Slide & Tài liệu Khác (${resource.styleTag || "Tổng hợp"})`
          : "Kho Slide Đại học"
    }`,
    `Định dạng    : ${resource.formats.join(", ")}`,
    `Quy cách     : ${
      resource.slideCount ? `${resource.slideCount} Slides` : ""
    }${resource.pageCount ? ` · ${resource.pageCount} Trang` : ""} (${
      resource.aspectRatio || "16:9"
    })`,
    `Mã lượt tải  : ${usedOrderCode || "MIEN-PHI"}`,
    ``,
    `ĐIỂM NỔI BẬT CỦA HỌC LIỆU:`,
    ...resource.highlights.map((h, i) => `${i + 1}. ${h}`),
    ``,
    `Cảm ơn bạn đã tin dùng Thư viện Học Liệu Số!`,
  ].join("\r\n");

  const filename = `${resource.slug}-hoc-lieu.txt`;
  return new NextResponse(guideContent, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
