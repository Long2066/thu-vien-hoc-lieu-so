import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getOrderByCode, PRIVATE_STORAGE_DIR, readDatabase } from "@/lib/store";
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
  const orderCodeParam = searchParams.get("orderCode");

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

  // Entitlement check: Free item OR verified PAID order containing this resource
  let authorized = resource.price === 0;
  if (!authorized && orderCodeParam) {
    const order = await getOrderByCode(Number(orderCodeParam));
    if (
      order &&
      order.status === "PAID" &&
      order.items.some((i) => i.resourceId === resource.id)
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json(
      { error: "Bạn chưa có quyền tải học liệu này. Vui lòng hoàn tất thanh toán." },
      { status: 403 }
    );
  }

  // If a real uploaded file exists in storage/private, stream it!
  if (resource.filePath) {
    const safeName = path.basename(resource.filePath);
    const fullPath = path.join(PRIVATE_STORAGE_DIR, safeName);
    try {
      const fileBuffer = await fs.readFile(fullPath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${encodeURIComponent(safeName)}"`,
        },
      });
    } catch {
      // Fallback below if file was moved
    }
  }

  // Clean starter package file for demo seed items before admin uploads actual PPTX/DOCX
  const guideContent = [
    `================================================================`,
    `THƯ VIỆN HỌC LIỆU SỐ – XÁC NHẬN QUYỀN TẢI HỌC LIỆU`,
    `================================================================`,
    `Tên học liệu : ${resource.title}`,
    `Phân khu     : ${resource.level === "thpt" ? `THPT – Bộ sách Kết nối tri thức (Lớp ${resource.grade} · ${resource.subjectName})` : "Kho Slide Đại học"}`,
    `Định dạng    : ${resource.formats.join(", ")}`,
    `Quy cách     : ${resource.slideCount ? `${resource.slideCount} Slides` : ""}${resource.pageCount ? ` · ${resource.pageCount} Trang` : ""} (${resource.aspectRatio || "16:9"})`,
    `Mã đơn hàng  : ${orderCodeParam || "MIEN-PHI"}`,
    ``,
    `HƯỚNG DẪN DÀNH CHO QUẢN TRỊ VIÊN:`,
    `Đây là tệp mẫu tự động vì học liệu demo chưa đính kèm tệp .pptx/.docx gốc.`,
    `Bạn có thể vào trang Quản trị (/admin) -> Sửa học liệu này -> Tải lên tệp gốc (.pptx, .docx, .zip)`,
    `để khách hàng nhận trực tiếp tệp gốc thật của bạn ngay sau khi thanh toán PayOS!`,
    ``,
    `ĐIỂM NỔI BẬT CỦA HỌC LIỆU:`,
    ...resource.highlights.map((h, i) => `${i + 1}. ${h}`),
    ``,
    `Cảm ơn bạn đã tin dùng Thư viện Học Liệu Số!`,
  ].join("\r\n");

  const filename = `${resource.slug}-goi-hoc-lieu.txt`;
  return new NextResponse(guideContent, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
