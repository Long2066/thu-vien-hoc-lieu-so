import { NextResponse } from "next/server";
import { readDatabase, upsertResource } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";
import { slugifyVietnamese } from "@/lib/utils";
import type {
  LevelKey,
  ResourceItem,
  SlidePreviewFrame,
} from "@/types/library";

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

    const level: LevelKey =
      body.level === "dai-hoc"
        ? "dai-hoc"
        : body.level === "khac"
          ? "khac"
          : "thpt";
    const db = await readDatabase();
    const existing = db.resources.find((r) => r.id === id);

    const slug =
      String(body.slug || "").trim() ||
      existing?.slug ||
      `${slugifyVietnamese(title)}-${String(Date.now()).slice(-4)}`;

    let subjectName: string | undefined;
    let resolvedSubjectId: string | undefined;

    if (level === "thpt") {
      const rawSubjectName =
        String(body.subjectName || "").trim() ||
        db.subjects.find((s) => s.id === body.subjectId)?.name ||
        "THPT";
      const subjectSlug = slugifyVietnamese(rawSubjectName) || "thpt";
      const matchedSub = db.subjects.find(
        (s) =>
          s.slug === subjectSlug ||
          s.name.trim().toLowerCase() === rawSubjectName.toLowerCase()
      );
      subjectName = rawSubjectName;
      resolvedSubjectId = matchedSub ? matchedSub.id : `sub-${subjectSlug}`;
    }

    const fullDescription =
      String(body.description ?? "").trim() ||
      String(body.shortDescription ?? "").trim();
    const shortDesc =
      String(body.shortDescription ?? "").trim() ||
      fullDescription.slice(0, 220) ||
      "Học liệu số thiết kế hiện đại, chỉnh sửa dễ dàng 100%.";

    const rawImages: string[] = Array.isArray(body.previewImages)
      ? body.previewImages
          .map((u: unknown) => String(u || "").trim())
          .filter(Boolean)
      : body.coverImage
        ? [String(body.coverImage).trim()].filter(Boolean)
        : [];
    const uniqueImages = Array.from(new Set(rawImages));
    const coverImage = uniqueImages[0] || undefined;

    const theme =
      body.coverTheme ||
      (level === "thpt" ? "blue" : level === "dai-hoc" ? "indigo" : "emerald");

    let previewSlides: SlidePreviewFrame[];
    if (uniqueImages.length > 0) {
      previewSlides = uniqueImages.map((imgUrl, idx) => ({
        id: `pv-${Date.now()}-${idx + 1}`,
        imageUrl: imgUrl,
        layout: idx === 0 ? "cover" : "bullets",
        theme,
        tag:
          level === "thpt"
            ? `${(subjectName || "THPT").toUpperCase()} · LỚP ${body.grade || 12}`
            : level === "dai-hoc"
              ? `${(body.styleTag || "SLIDE ĐẠI HỌC").toUpperCase()} · TRANG ${idx + 1}/${uniqueImages.length}`
              : `${(body.styleTag || "TÀI LIỆU KHÁC").toUpperCase()} · TRANG ${idx + 1}/${uniqueImages.length}`,
        title: idx === 0 ? title : `${title} — Trang ${idx + 1}`,
        subtitle:
          idx === 0
            ? fullDescription.slice(0, 140) ||
              "Thiết kế hiện đại · Chuẩn font tiếng Việt · Chỉnh sửa 100%"
            : undefined,
        highlight:
          idx === 0
            ? body.slideCount
              ? `${body.slideCount} Slides`
              : "Chuẩn HD"
            : undefined,
      }));
    } else if (
      Array.isArray(body.previewSlides) &&
      body.previewSlides.length > 0
    ) {
      previewSlides = body.previewSlides;
    } else {
      previewSlides = [
        {
          id: `pv-${Date.now()}-1`,
          imageUrl: undefined,
          layout: "cover",
          theme,
          tag:
            level === "thpt"
              ? `${(subjectName || "THPT").toUpperCase()} · LỚP ${body.grade || 12}`
              : level === "dai-hoc"
                ? `${(body.styleTag || "SLIDE ĐẠI HỌC").toUpperCase()} · 16:9 HD`
                : `${(body.styleTag || "TÀI LIỆU KHÁC").toUpperCase()} · 16:9 HD`,
          title,
          subtitle:
            shortDesc ||
            "Thiết kế hiện đại · Chuẩn font tiếng Việt · Chỉnh sửa 100%",
          highlight: body.slideCount ? `${body.slideCount} Slides` : "Chuẩn HD",
        },
      ];
    }

    const item: ResourceItem = {
      id,
      slug,
      title,
      shortDescription: shortDesc,
      description: fullDescription || title,
      level,
      kind: body.kind || "slide",
      formats:
        Array.isArray(body.formats) && body.formats.length > 0
          ? body.formats
          : ["PPTX"],
      textbook: level === "thpt" ? "Kết nối tri thức" : undefined,
      grade:
        level === "thpt"
          ? (Number(body.grade || 12) as 10 | 11 | 12)
          : undefined,
      semester: level === "thpt" ? body.semester || "HK1" : undefined,
      subjectId: level === "thpt" ? resolvedSubjectId : undefined,
      subjectName: level === "thpt" ? subjectName : undefined,
      chapterId: undefined,
      chapterName: undefined,
      lessonId: undefined,
      lessonName: undefined,
      styleTag:
        level === "dai-hoc"
          ? String(body.styleTag || "").trim() || "Học thuật"
          : level === "khac"
            ? String(body.styleTag || "").trim() || "Tài liệu khác"
            : undefined,
      tags: Array.isArray(body.tags)
        ? body.tags
        : String(body.tags || "")
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean),
      price: Math.max(0, Number(body.price || 0)),
      originalPrice: body.originalPrice
        ? Number(body.originalPrice)
        : undefined,
      slideCount: body.slideCount ? Number(body.slideCount) : undefined,
      pageCount: body.pageCount ? Number(body.pageCount) : undefined,
      aspectRatio: body.aspectRatio || "16:9",
      fileSize: body.fileSize || existing?.fileSize || "15.0 MB",
      software:
        Array.isArray(body.software) && body.software.length > 0
          ? body.software
          : existing?.software || ["PowerPoint 2019+", "Canva"],
      editable: body.editable !== false,
      fontIncluded: body.fontIncluded !== false,
      downloads:
        body.downloads !== undefined
          ? Number(body.downloads)
          : (existing?.downloads ?? 0),
      rating:
        body.rating !== undefined
          ? Number(body.rating)
          : (existing?.rating ?? 5.0),
      reviewCount:
        body.reviewCount !== undefined
          ? Number(body.reviewCount)
          : (existing?.reviewCount ?? 1),
      featured: Boolean(body.featured),
      isNew: body.isNew !== false,
      isCombo: body.kind === "combo" || Boolean(body.isCombo),
      comboIncludes: Array.isArray(body.comboIncludes)
        ? body.comboIncludes
        : existing?.comboIncludes,
      coverImage,
      coverTheme: theme,
      previewSlides,
      highlights:
        Array.isArray(body.highlights) && body.highlights.length > 0
          ? body.highlights
          : existing?.highlights?.length
            ? existing.highlights
            : [
                "Thiết kế sắc nét, căn lưới chuẩn xác, chỉnh sửa 100% nội dung",
                "Kèm bộ font Việt hóa chuẩn không lỗi chữ khi trình chiếu",
              ],
      filePath: body.filePath || undefined,
      createdAt: body.createdAt || existing?.createdAt || now,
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
