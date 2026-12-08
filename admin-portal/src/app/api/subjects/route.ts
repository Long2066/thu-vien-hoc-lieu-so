import { NextResponse } from "next/server";
import { addThptLesson, addThptSubject, deleteThptLesson } from "@/lib/store";
import { verifyAdminRequest } from "@/lib/auth";

export async function POST(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền quản trị." }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.mode === "subject") {
      if (!body.name) {
        return NextResponse.json({ error: "Vui lòng nhập tên môn học." }, { status: 400 });
      }
      const created = await addThptSubject({
        name: String(body.name),
        description: body.description ? String(body.description) : undefined,
        color: body.color,
      });
      return NextResponse.json({ ok: true, subject: created }, { status: 201 });
    }

    const { subjectId, grade, semester, chapterName, lessonCode, lessonName } = body;
    if (!subjectId || !chapterName || !lessonName) {
      return NextResponse.json(
        { error: "Vui lòng chọn môn, nhập tên chương và tên bài học." },
        { status: 400 }
      );
    }

    const updated = await addThptLesson({
      subjectId,
      grade: Number(grade || 12) as 10 | 11 | 12,
      semester: semester || "HK1",
      chapterName,
      lessonCode: lessonCode || "",
      lessonName,
    });

    if (!updated) {
      return NextResponse.json({ error: "Không tìm thấy môn học." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, subject: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Lỗi cập nhật chương trình." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json({ error: "Không có quyền xóa." }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const subjectId = searchParams.get("subjectId") || "";
  const chapterId = searchParams.get("chapterId") || "";
  const lessonId = searchParams.get("lessonId") || "";
  const ok = await deleteThptLesson(subjectId, chapterId, lessonId);
  return NextResponse.json({ ok });
}
