import { NextResponse } from "next/server";
import { readDatabase, upsertResource } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";
import { slugifyVietnamese } from "@/lib/utils";
import type { ResourceItem } from "@/types/library";

export async function GET() {
  const db = await readDatabase();
  return NextResponse.json({
    resources: db.resources,
    subjects: db.subjects,
    orders: db.orders,
    requests: db.requests,
  });
}

export async function POST(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json(
      { error: "Không có quyền quản trị. Vui lòng đăng nhập tài khoản Admin." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const now = new Date().toISOString();
    const id = body.id || `res-${Date.now()}`;
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Tên học liệu không được để trống." },
        { status: 400 }
      );
    }

    const level = body.level === "dai-hoc" ? "dai-hoc" : "thpt";
    const slug =
      String(body.slug || "").trim() ||
      `${slugifyVietnamese(title)}-${String(Date.now()).slice(-4)}`;

    const db = await readDatabase();
    let subjectName = body.subjectName;
    let chapterName = body.chapterName;
    let lessonName = body.lessonName;

    if (level === "thpt" && body.subjectId) {
      const sub = db.subjects.find((s) => s.id === body.subjectId);
      if (sub) {
        subjectName = sub.name;
        const ch = sub.chapters.find((c) => c.id === body.chapterId);
        if (ch) {
          chapterName = ch.name;
          const les = ch.lessons.find((l) => l.id === body.lessonId);
          if (les) lessonName = les.name;
        }
      }
    }

    const previewSlides =
      Array.isArray(body.previewSlides) && body.previewSlides.length > 0
        ? body.previewSlides
        : [
            {
              id: `pv-${Date.now()}-1`,
              imageUrl: body.coverImage || undefined,
              layout: "cover",
              theme: body.coverTheme || (level === "thpt" ? "blue" : "indigo"),
              tag:
                level === "thpt"
                  ? `${(subjectName || "THPT").toUpperCase()} ${body.grade || 12} · KẾT NỐI TRI THỨC`
                  : `${(body.styleTag || "SLIDE ĐẠI HỌC").toUpperCase()} · 16:9 HD`,
              title,
              subtitle:
                String(body.shortDescription || "").trim() ||
                "Thiết kế hiện đại · Chuẩn font tiếng Việt · Chỉnh sửa 100%",
              highlight: body.slideCount ? `${body.slideCount} Slides` : "Chuẩn HD",
            },
          ];

    const item: ResourceItem = {
      id,
      slug,
      title,
      shortDescription:
        String(body.shortDescription || "").trim() ||
        "Học liệu số thiết kế hiện đại, chỉnh sửa dễ dàng 100%.",
      description:
        String(body.description || "").trim() ||
        String(body.shortDescription || "").trim() ||
        title,
      level,
      kind: body.kind || "slide",
      formats:
        Array.isArray(body.formats) && body.formats.length > 0
          ? body.formats
          : ["PPTX"],
      textbook: level === "thpt" ? "Kết nối tri thức" : undefined,
      grade: level === "thpt" ? Number(body.grade || 12) as 10 | 11 | 12 : undefined,
      semester: level === "thpt" ? body.semester || "HK1" : undefined,
      subjectId: level === "thpt" ? body.subjectId : undefined,
      subjectName: level === "thpt" ? subjectName : undefined,
      chapterId: level === "thpt" ? body.chapterId : undefined,
      chapterName: level === "thpt" ? chapterName : undefined,
      lessonId: level === "thpt" ? body.lessonId : undefined,
      lessonName: level === "thpt" ? lessonName : undefined,
      styleTag: level === "dai-hoc" ? body.styleTag || "Học thuật" : undefined,
      tags: Array.isArray(body.tags)
        ? body.tags
        : String(body.tags || "")
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean),
      price: Math.max(0, Number(body.price || 0)),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      slideCount: body.slideCount ? Number(body.slideCount) : undefined,
      pageCount: body.pageCount ? Number(body.pageCount) : undefined,
      aspectRatio: body.aspectRatio || "16:9",
      fileSize: body.fileSize || "15.0 MB",
      software:
        Array.isArray(body.software) && body.software.length > 0
          ? body.software
          : ["PowerPoint 2019+", "Canva"],
      editable: body.editable !== false,
      fontIncluded: body.fontIncluded !== false,
      downloads: Number(body.downloads || 0),
      rating: Number(body.rating || 5.0),
      reviewCount: Number(body.reviewCount || 1),
      featured: Boolean(body.featured),
      isNew: body.isNew !== false,
      isCombo: body.kind === "combo" || Boolean(body.isCombo),
      comboIncludes: Array.isArray(body.comboIncludes)
        ? body.comboIncludes
        : undefined,
      coverImage: body.coverImage || undefined,
      coverTheme: body.coverTheme || (level === "thpt" ? "blue" : "indigo"),
      previewSlides,
      highlights:
        Array.isArray(body.highlights) && body.highlights.length > 0
          ? body.highlights
          : [
              "Thiết kế sắc nét, căn lưới chuẩn xác, chỉnh sửa 100% nội dung",
              "Kèm bộ font Việt hóa chuẩn không lỗi chữ khi trình chiếu",
            ],
      filePath: body.filePath || undefined,
      createdAt: body.createdAt || now,
      updatedAt: now,
    };

    const saved = await upsertResource(item);
    return NextResponse.json({ ok: true, resource: saved }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu học liệu." },
      { status: 500 }
    );
  }
}
